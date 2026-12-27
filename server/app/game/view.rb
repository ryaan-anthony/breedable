# What one player is allowed to see. Names, creatures and counts, never keys, hidden genes or who owns a descendant (COL-010, GEN-015).
class View
  NEIGHBORS = 40      # members sent at a time (TEC-016)
  EACH = 6            # creatures shown per member; the rest come when you look at that member
  TABLE = 60
  PALS = 12           # friends in your meadow, whoever played last first (ENC-009)

  def initialize(player) = @me = player

  def world
    friends = Player.where(id: @me.friend_ids).order(:name).to_a
    invites = Invite.where(to: @me).includes(:circle, :from).to_a
    waves = Wave.live.where(to: @me).where.not(from_id: @me.hidden_ids).includes(:from).order(:sent_at).to_a
    look_up(friends + invites.map(&:from) + waves.map(&:from))
    { me: { id: @me.id, name: @me.name, started: @me.last_wild_on.present?, guide: @me.guide&.as_seen, asked_at: @me.asked_at }, creatures: @me.creatures.order(:walk_order, :created_at).map(&:as_mine), friends: friends.map { |p| face(p) },
      circles: @me.circles.order(:created_at).map { |c| brief(c) }, invites: invites.map { |i| { id: i.id, circle: brief(i.circle), from: face(i.from) } },
      requests: Request.live.where(from: @me).or(Request.live.where(to: @me)).includes(:from, :to, :offered, :wanted).order(:created_at).map { |r| ask(r) },
      waves: waves.map { |w| face(w.from) },
      blocked: Block.where(player: @me).includes(:blocked).map { |b| person(b.blocked) } }
  end

  # Players can find out who lives in Breedable (RES-008). Residents are never told who anyone is (RES-015).
  def person(p) = { id: p.id, name: p.name, **(p.resident? && !@me.resident? ? { lives_here: true } : {}) }

  def meadow
    friends = @me.friend_ids
    meadow = Meadow.new(@me)
    all = meadow.people.to_a | Player.where(id: friends - @me.hidden_ids).order(Arel.sql("seen_at desc nulls last")).limit(PALS).to_a # friends are always there (ENC-031)
    walkers = Creature.where(owner_id: all.map(&:id), place: "walk").order(:walk_order).group_by(&:owner_id)
    spots = meadow.spots
    sent, got = Wave.live.where(from: @me).pluck(:to_id), Wave.live.where(to: @me).pluck(:from_id)
    { people: all.map { |p| person(p).merge(friend: friends.include?(p.id), place: spots[p.id] || (friends.include?(p.id) && here?(p) ? p.place : "meadow"), **(friends.include?(p.id) ? { here: here?(p) } : {}), waved: got.include?(p.id), you_waved: sent.include?(p.id), showcase: (walkers[p.id] || []).map(&:as_seen)) } }
  end

  def brief(c) = { id: c.id, name: c.name, people: people[c.id].to_i, creatures: residents[c.id].to_i, changed_at: c.updated_at }
  # Everything one member keeps in a circle, a page at a time.
  def member(circle, player_id, after: 0)
    raise Refused, :not_found if @me.hidden_ids.include?(player_id) || !circle.memberships.exists?(player_id:)
    page(circle.creatures.where(owner_id: player_id), after)
  end

  # Everything a friend has, wherever it lives. Which circles they are in stays out of it (ENC-031).
  def friend(player_id, after: 0)
    raise Refused, :not_friends unless @me.friend_ids.include?(player_id) && !@me.hidden_ids.include?(player_id)
    page(Creature.where(owner_id: player_id, opened: true, hatches_at: ..Time.current), after).then { |r| r.merge(creatures: r[:creatures].map { |c| private_(c) }) }
  end

  def table(circle, after: 0) = page(circle.creatures.where(listed: true).where.not(owner_id: @me.hidden_ids).includes(:owner), after) { |c| { owner: person(c.owner) } }

  def ask(r) = { id: r.id, kind: r.kind, circle_id: r.circle_id, mine: r.from_id == @me.id, from: person(r.from), to: person(r.to), offered: seen(r.offered, r), wanted: seen(r.wanted, r), expires_at: r.expires_at }

  # A neighborhood: you, your friends, the people they brought, then whoever was here lately.
  def circle(circle, after: 0)
    hidden, friends = @me.hidden_ids, @me.friend_ids
    everyone = circle.memberships.where.not(player_id: hidden)
    order = Arel.sql(ActiveRecord::Base.sanitize_sql([ "case when memberships.player_id = :me then 0 when memberships.player_id in (:f) then 1 when memberships.invited_by_id in (:f) then 2 else 3 end, players.seen_at desc nulls last, players.id", { me: @me.id, f: friends.presence || [ @me.id ] } ]))
    members = everyone.joins(:player).includes(:player).order(order).offset(after).limit(NEIGHBORS).to_a
    ids = members.map(&:player_id)
    walkers = Creature.where(owner_id: ids, place: "walk").order(:walk_order).group_by(&:owner_id)
    inviters = Player.where(id: members.map(&:invited_by_id).compact - hidden).to_h { |p| [ p.id, person(p) ] }
    { **brief(circle), more: everyone.count > after + members.size,
      members: members.map { |m| person(m.player).merge(friend: friends.include?(m.player_id), here: here?(m.player), brought_by: inviters[m.invited_by_id], showcase: (walkers[m.player_id] || []).map(&:as_seen)) },
      residents: few_each(circle, ids).map { |c| c.as_seen.merge(owner_id: c.owner_id) },
      **table(circle).then { |t| { table: t[:creatures], table_more: t[:more] } },
      lately: Event.where(circle:).where("player_id is null or player_id not in (?)", hidden.presence || [ SecureRandom.uuid ]).includes(:player).order(created_at: :desc).limit(20).map { |e| { kind: e.kind, who: e.player && person(e.player), species: e.species, at: e.created_at } } }
  end

  private

  def here?(p) = p.seen_at.to_i > 6.minutes.ago.to_i
  def private_(c) = c.except(:place, :circle_id, :listed)
  def seen(c, r) = r.circle_id || c.owner_id == @me.id ? c.as_seen : private_(c.as_seen)

  # Whoever walks in front, so there is someone to see (ENC-006).
  def look_up(players) = @leaders = Creature.where(owner_id: players.map(&:id), place: "walk", walk_order: 0).index_by(&:owner_id)
  def face(p) = person(p).merge(**(pals.include?(p.id) ? { here: here?(p) } : {}), showcase: [ @leaders[p.id]&.as_seen ].compact)

  def pals = @pals ||= @me.friend_ids.to_set
  def circle_ids = @circle_ids ||= @me.memberships.pluck(:circle_id) + Invite.where(to: @me).pluck(:circle_id)
  def people = @people ||= Membership.where(circle_id: circle_ids).group(:circle_id).count
  def residents = @residents ||= Creature.where(circle_id: circle_ids).group(:circle_id).count

  def page(creatures, after)
    found = creatures.order(updated_at: :desc, id: :asc).offset(after).limit(TABLE + 1).to_a
    { creatures: found.first(TABLE).map { |c| c.as_seen.merge(owner_id: c.owner_id, **(block_given? ? yield(c) : {})) }, more: found.size > TABLE }
  end

  def few_each(circle, ids)
    ranked = circle.creatures.where(owner_id: ids).select("creatures.*, row_number() over (partition by owner_id order by updated_at desc, id) as turn")
    Creature.from(ranked, :creatures).where("turn <= ?", EACH).order(:turn, :id)
  end
end
