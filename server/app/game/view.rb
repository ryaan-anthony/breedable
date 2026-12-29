# What one player is allowed to see. Names, creatures and counts, never keys, hidden genes or who owns a descendant (COL-010, GEN-015).
class View
  NEIGHBORS = 40      # members sent at a time (TEC-016)
  TABLE = 60
  PALS = 12           # friends in your meadow, whoever played last first (ENC-009)
  LOCALS = 4          # and residents among them, so it never gets crowded

  def initialize(player) = @me = player

  def world
    friends = Player.where(id: @me.friend_ids).order(:name).to_a
    invites = Invite.where(to: @me).includes(:circle, :from).to_a
    waves = Wave.live.where(to: @me).where.not(from_id: @me.hidden_ids).includes(:from).order(:sent_at).to_a
    look_up(friends + invites.map(&:from) + waves.map(&:from))
    { now: Time.current, me: { id: @me.id, name: @me.name, started: @me.last_wild_on.present?, asked_at: @me.asked_at, places: @me.places, dipped_at: @me.dipped_at }, creatures: @me.creatures.includes(:parent_a, :parent_b).order(:walk_order, :created_at).map(&:as_mine), picked: Deck.new(@me).picked, friends: friends.map { |p| face(p) },
      groves: @me.circles.order(:created_at).map { |c| brief(c) }, invites: invites.map { |i| { id: i.id, grove: brief(i.circle), from: face(i.from) } },
      requests: Request.live.where(from: @me).or(Request.live.where(to: @me)).includes(:from, :to, :offered, :wanted).order(:created_at).map { |r| ask(r) },
      waves: waves.map { |w| face(w.from) },
      blocked: Block.where(player: @me).includes(:blocked).map { |b| person(b.blocked) } }
  end

  # Players can find out who lives in Odd Acre (RES-008). Residents are never told who anyone is (RES-015).
  def person(p) = { id: p.id, name: p.name, **(p.resident? && !@me.resident? ? { lives_here: true } : {}) }

  def meadow
    friends, met = @me.friend_ids, @me.met_ids
    meadow = Meadow.new(@me)
    pals = Player.where(id: friends - @me.hidden_ids).order(Arel.sql("seen_at desc nulls last"))
    all = meadow.people.to_a | (@me.resident? ? pals.limit(PALS).to_a : pals.people.limit(PALS).to_a | pals.residents.limit(LOCALS).to_a) # friends are always there (ENC-031)
    walkers = Creature.where(owner_id: all.map(&:id), place: "walk").order(:walk_order).group_by(&:owner_id)
    spots = meadow.spots
    sent, got = Wave.live.where(from: @me).pluck(:to_id), Wave.live.where(to: @me).pluck(:from_id)
    { people: all.map { |p| person(p).merge(friend: friends.include?(p.id), met: met.include?(p.id), place: spots[p.id] || (friends.include?(p.id) && here?(p) ? told(p) : "meadow"), **(friends.include?(p.id) ? { here: here?(p) } : {}), waved: got.include?(p.id), you_waved: sent.include?(p.id), showcase: (walkers[p.id] || []).map(&:as_seen)) } }
  end

  def brief(c) = { id: c.id, name: c.name, people: people[c.id].to_i }

  # For the friends list: how many of each one's creatures could match with one of mine, and which kinds they have to look for (ENC-045).
  def friends
    kinds = Creature.free.where(owner_id: @me.friend_ids - @me.hidden_ids).distinct.pluck(:owner_id, :genus, :species).group_by(&:first).transform_values { |l| l.flat_map { |_, *k| k }.uniq }
    { matches: Deck.new(@me).with_friends, kinds: }
  end

  # Everything a friend has, wherever it lives. Which groves they are in stays out of it (ENC-031).
  def friend(player_id, after: 0)
    raise Refused, :not_friends unless @me.friend_ids.include?(player_id) && !@me.hidden_ids.include?(player_id)
    page(Creature.where(owner_id: player_id, opened: true, hatches_at: ..Time.current), after).then { |r| r.merge(creatures: r[:creatures].map { |c| private_(c) }) }
  end

  def ask(r) = { id: r.id, kind: r.kind, mine: r.from_id == @me.id, from: person(r.from), to: person(r.to), offered: seen(r.offered), wanted: seen(r.wanted), expires_at: r.expires_at }

  # Who shares a grove: friends first, then whoever was here lately. Each wakes a tree (CIR-041).
  def grove(circle, after: 0)
    hidden, friends = @me.hidden_ids, @me.friend_ids
    everyone = circle.memberships.where.not(player_id: [ @me.id, *hidden ])
    order = Arel.sql(ActiveRecord::Base.sanitize_sql([ "case when memberships.player_id in (:f) then 1 when memberships.invited_by_id in (:f) then 2 else 3 end, players.seen_at desc nulls last, players.id", { f: friends.presence || [ @me.id ] } ]))
    members = everyone.joins(:player).includes(:player).order(order).offset(after).limit(NEIGHBORS).to_a
    walkers = Creature.where(owner_id: members.map(&:player_id), place: "walk").order(:walk_order).group_by(&:owner_id)
    met, sent, got = @me.met_ids, Wave.live.where(from: @me).pluck(:to_id), Wave.live.where(to: @me).pluck(:from_id)
    { **brief(circle), more: everyone.count > after + members.size,
      members: members.map { |m| person(m.player).merge(friend: friends.include?(m.player_id), met: met.include?(m.player_id), here: here?(m.player), inside: here?(m.player) && m.player.place == circle.id, waved: got.include?(m.player_id), you_waved: sent.include?(m.player_id), showcase: (walkers[m.player_id] || []).map(&:as_seen)) } }
  end

  private

  def here?(p) = p.seen_at.to_i > 6.minutes.ago.to_i
  # A grove is only ever mentioned to those who share it.
  def told(p) = p.place.in?([ "meadow", *Meadow::HAUNTS ]) || groves.include?(p.place) ? p.place : "meadow"
  def groves = @groves ||= @me.memberships.pluck(:circle_id)
  def private_(c) = c.except(:place).merge(nesting: c[:place] == "nest")
  def seen(c) = c.owner_id == @me.id ? c.as_seen : private_(c.as_seen)

  # Whoever walks in front, so there is someone to see (ENC-006).
  def look_up(players) = @leaders = Creature.where(owner_id: players.map(&:id), place: "walk", walk_order: 0).index_by(&:owner_id)
  def face(p) = person(p).merge(**(pals.include?(p.id) ? { here: here?(p), **(p.resident? || @me.resident? ? {} : { places: p.places }) } : {}), showcase: [ @leaders[p.id]&.as_seen ].compact)

  def pals = @pals ||= @me.friend_ids.to_set
  def circle_ids = @circle_ids ||= @me.memberships.pluck(:circle_id) + Invite.where(to: @me).pluck(:circle_id)
  def people = @people ||= Membership.where(circle_id: circle_ids).where.not(player_id: @me.hidden_ids).group(:circle_id).count

  def page(creatures, after)
    found = creatures.order(updated_at: :desc, id: :asc).offset(after).limit(TABLE + 1).to_a
    { creatures: found.first(TABLE).map { |c| c.as_seen.merge(owner_id: c.owner_id) }, more: found.size > TABLE }
  end
end
