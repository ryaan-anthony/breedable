# The cards one creature can swipe through: the free creatures of everyone its owner has met, of the same family and not related, shuffled (BRD-014, BRD-015).
class Deck
  ROUND = 24
  # Parent, grandparent, full or half sibling (BRD-004), for a pair m and t.
  RELATED = <<~SQL.squish.freeze
    (t.id in (m.parent_a_id, m.parent_b_id) or m.id in (t.parent_a_id, t.parent_b_id) or m.parent_a_id in (t.parent_a_id, t.parent_b_id) or m.parent_b_id in (t.parent_a_id, t.parent_b_id)
     or exists (select 1 from creatures g where g.id in (m.parent_a_id, m.parent_b_id) and t.id in (g.parent_a_id, g.parent_b_id))
     or exists (select 1 from creatures g where g.id in (t.parent_a_id, t.parent_b_id) and m.id in (g.parent_a_id, g.parent_b_id)))
  SQL
  FREE = ->(c) { "#{c}.place in ('home', 'walk') and #{c}.opened and #{c}.hatches_at <= :now" }
  RESTED = ->(c) { "(#{c}.ready_at is null or #{c}.ready_at <= :now)" }
  # Everyone keeps one free creature, so somebody always walks with them.
  SPARE = "(select count(*) from creatures o where o.owner_id = t.owner_id and #{FREE['o']}) > 1".freeze
  PAIR = "m.genus = t.genus and #{FREE['m']} and #{FREE['t']} and #{RELATED} is not true".freeze
  NOT_REFUSED = "not exists (select 1 from picks n where n.from_id = m.id and n.to_id = t.id and not n.yes and n.created_at > :now::timestamp - interval '1 day')".freeze

  # Picks a resident could answer right now, for the program that plays them (RES-019).
  def self.unanswered
    Creature.find_by_sql([ "select distinct r.resident_number, y.id as pick from picks y join creatures m on m.id = y.to_id join players r on r.id = m.owner_id and r.resident_number is not null join creatures t on t.id = y.from_id and #{PAIR} where y.yes and #{RESTED['m']} and #{RESTED['t']} and #{NOT_REFUSED} and #{SPARE} limit 500", { now: Time.current } ]).map { |r| [ r.resident_number, r.pick ] }
  end

  def initialize(player) = @me = player

  def cards(id)
    me = @me.creatures.find_by(id:) or raise Refused, :not_found
    raise Refused, :nesting if me.place == "nest"
    raise Refused, :not_hatched unless me.free?
    return { cards: [], last: true } if alone?
    found = Creature.find_by_sql([ <<~SQL, { me: me.id, people:, round: ROUND, now: Time.current } ])
      select t.*, #{back} as picked_you from creatures m join creatures t on t.owner_id in (:people) and #{PAIR}
      where m.id = :me and #{NOT_REFUSED} and #{SPARE}
        and (#{back} or not exists (select 1 from picks p where p.to_id in (m.id, t.id) and p.from_id in (m.id, t.id) and p.yes))
      order by picked_you desc, #{RESTED['t']} desc, random() limit :round
    SQL
    owners = Player.where(id: found.map(&:owner_id)).index_by(&:id)
    view = View.new(@me)
    { cards: found.map { |c| c.as_seen.except(:place).merge(owner: view.person(owners[c.owner_id]), picked_you: c.picked_you, resting: c.cooling?) }, ready_at: me.cooling? ? me.ready_at : nil }
  end

  # Which of my creatures somebody picked and could nest with right now.
  def picked
    return [] if alone?
    Creature.find_by_sql([ "select distinct m.id from picks y join creatures m on m.id = y.to_id and m.owner_id = :mine join creatures t on t.id = y.from_id and #{PAIR} where y.yes and #{RESTED['m']} and #{RESTED['t']} and #{NOT_REFUSED} and #{SPARE}", { mine: @me.id, now: Time.current } ]).map(&:id)
  end

  # For each friend, how many of their creatures could match with one of mine.
  def with_friends
    return {} if alone? || (ids = @me.friend_ids - @me.hidden_ids).empty?
    Creature.find_by_sql([ "select t.owner_id, count(distinct t.id) as n from creatures m join creatures t on t.owner_id in (:ids) and #{PAIR} where m.owner_id = :mine and #{SPARE} group by t.owner_id", { mine: @me.id, ids:, now: Time.current } ]).to_h { |r| [ r.owner_id, r.n ] }
  end

  private

  def alone? = @me.creatures.free.count < 2
  def people = ((@me.met_ids | @me.friend_ids) - @me.hidden_ids).presence || [ nil ]
  def back = "(exists (select 1 from picks b where b.from_id = t.id and b.to_id = m.id and b.yes) and #{RESTED['m']} and #{RESTED['t']})"
end
