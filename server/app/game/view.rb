# What one player is allowed to see. Names, creatures and counts, never keys, hidden genes or who owns a descendant (COL-010, GEN-015).
class View
  NEIGHBORS = 40      # members sent at a time (TEC-016)
  RESIDENTS = 120
  TABLE = 60

  def initialize(player) = @me = player

  def world
    friends = Player.where(id: @me.friend_ids).order(:name)
    { me: { id: @me.id, name: @me.name, started: @me.last_wild_on.present? }, creatures: @me.creatures.order(:walk_order, :created_at).map(&:as_mine), friends: friends.map { |p| person(p) },
      circles: @me.circles.order(:created_at).map { |c| brief(c) }, invites: Invite.where(to: @me).includes(:circle, :from).map { |i| { id: i.id, circle: brief(i.circle), from: person(i.from) } },
      requests: Request.live.where(from: @me).or(Request.live.where(to: @me)).includes(:from, :to, :offered, :wanted).order(:created_at).map { |r| ask(r) },
      blocked: Block.where(player: @me).includes(:blocked).map { |b| person(b.blocked) } }
  end

  def person(p) = { id: p.id, name: p.name }
  def brief(c) = { id: c.id, name: c.name, people: c.memberships.count, creatures: c.creatures.count }
  def ask(r) = { id: r.id, kind: r.kind, circle_id: r.circle_id, mine: r.from_id == @me.id, from: person(r.from), to: person(r.to), offered: r.offered.as_seen, wanted: r.wanted.as_seen, expires_at: r.expires_at }

  # A neighborhood: you, your friends, the people they brought, then whoever was here lately.
  def circle(circle, after: nil)
    hidden, friends = @me.hidden_ids, @me.friend_ids
    everyone = circle.memberships.where.not(player_id: hidden)
    order = Arel.sql(ActiveRecord::Base.sanitize_sql([ "case when memberships.player_id = :me then 0 when memberships.player_id in (:f) then 1 when memberships.invited_by_id in (:f) then 2 else 3 end, players.seen_at desc nulls last, players.id", { me: @me.id, f: friends.presence || [ @me.id ] } ]))
    members = everyone.joins(:player).includes(:player).order(order).offset(after.to_i.clamp(0, 100_000)).limit(NEIGHBORS).to_a
    ids = members.map(&:player_id)
    walkers = Creature.where(owner_id: ids, place: "walk").order(:walk_order).group_by(&:owner_id)
    listed = circle.creatures.where(listed: true).where.not(owner_id: hidden).order(updated_at: :desc).limit(TABLE)
    names = Player.where(id: members.map(&:invited_by_id).compact - hidden).pluck(:id, :name).to_h
    { **brief(circle), more: everyone.count > after.to_i + members.size,
      members: members.map { |m| person(m.player).merge(friend: friends.include?(m.player_id), here: m.player.seen_at.to_i > 6.minutes.ago.to_i, brought_by: names[m.invited_by_id], showcase: (walkers[m.player_id] || []).map(&:as_seen)) },
      residents: circle.creatures.where(owner_id: ids).order(updated_at: :desc).limit(RESIDENTS).map { |c| c.as_seen.merge(owner_id: c.owner_id) },
      table: listed.includes(:owner).map { |c| c.as_seen.merge(owner: person(c.owner)) },
      lately: Event.where(circle:).where("player_id is null or player_id not in (?)", hidden.presence || [ SecureRandom.uuid ]).includes(:player).order(created_at: :desc).limit(20).map { |e| { kind: e.kind, who: e.player&.name, species: e.species, at: e.created_at } } }
  end
end
