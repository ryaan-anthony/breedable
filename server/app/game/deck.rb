# The cards one creature can swipe through: the free creatures of everyone its owner has met, of the same family and not related, shuffled (BRD-014, BRD-015).
class Deck
  ROUND = 24
  # Parent, grandparent, full or half sibling (BRD-004), for a pair m and t.
  RELATED = <<~SQL.squish.freeze
    (t.id in (m.parent_a_id, m.parent_b_id) or m.id in (t.parent_a_id, t.parent_b_id) or m.parent_a_id in (t.parent_a_id, t.parent_b_id) or m.parent_b_id in (t.parent_a_id, t.parent_b_id)
     or exists (select 1 from creatures g where g.id in (m.parent_a_id, m.parent_b_id) and t.id in (g.parent_a_id, g.parent_b_id))
     or exists (select 1 from creatures g where g.id in (t.parent_a_id, t.parent_b_id) and m.id in (g.parent_a_id, g.parent_b_id)))
  SQL
  # Out and about: m is mine, t is theirs, o any other of theirs. Rested: ready to nest now (BRD-002).
  FREE_M = "m.place in ('home', 'walk') and m.opened and m.hatches_at <= :now".freeze
  FREE_T = "t.place in ('home', 'walk') and t.opened and t.hatches_at <= :now".freeze
  RESTED = "(m.ready_at is null or m.ready_at <= :now) and (t.ready_at is null or t.ready_at <= :now)".freeze
  # Everyone keeps one free creature, so somebody always walks with them (BRD-016).
  SPARE = "(select count(*) from creatures o where o.owner_id = t.owner_id and o.place in ('home', 'walk') and o.opened and o.hatches_at <= :now) > 1".freeze
  PAIR = "m.genus = t.genus and #{FREE_M} and #{FREE_T} and #{RELATED} is not true".freeze
  NOT_REFUSED = "not exists (select 1 from picks n where n.from_id = m.id and n.to_id = t.id and not n.yes and n.created_at > :now::timestamp - interval '1 day')".freeze
  BACK = "(exists (select 1 from picks b where b.from_id = t.id and b.to_id = m.id and b.yes) and #{RESTED})".freeze

  CARDS = <<~SQL.squish.freeze
    select t.*, #{BACK} as picked_you from creatures m join creatures t on t.owner_id in (:people) and #{PAIR}
    where m.id = :me and t.genus = :genus and #{NOT_REFUSED} and #{SPARE}
      and (#{BACK} or not exists (select 1 from picks p where p.to_id in (m.id, t.id) and p.from_id in (m.id, t.id) and p.yes))
    order by t.id is not distinct from :first::uuid desc, picked_you desc, (t.ready_at is null or t.ready_at <= :now) desc, random() limit :round
  SQL
  PICKED = "select distinct m.id from picks y join creatures m on m.id = y.to_id and m.owner_id = :mine join creatures t on t.id = y.from_id and #{PAIR} where y.yes and #{RESTED} and #{NOT_REFUSED} and #{SPARE}".freeze
  UNANSWERED = "select r.resident_number, y.id as pick from picks y join creatures m on m.id = y.to_id join players r on r.id = m.owner_id and r.resident_number is not null join creatures t on t.id = y.from_id and #{PAIR} where y.yes and #{RESTED} and #{NOT_REFUSED} and #{SPARE} and y.created_at > :now::timestamp - interval '10 minutes' order by y.created_at desc limit 500".freeze
  WITH_FRIENDS = "select t.owner_id, count(distinct t.id) as n from creatures m join creatures t on t.owner_id in (:ids) and #{PAIR} where m.owner_id = :mine and #{SPARE} group by t.owner_id".freeze

  # Fresh picks a resident could answer right now, for the program that plays them (RES-019). Older ones it finds on its own next look.
  def self.unanswered = Creature.find_by_sql([ UNANSWERED, { now: Time.current } ]).map { |r| [ r.resident_number, r.pick ] }

  def initialize(player) = @me = player

  # first: the card to put on top, for someone who came looking for that one. It still has to be one of the cards.
  def cards(id, first: nil)
    me = @me.creatures.find_by(id:) or raise Refused, :not_found
    raise Refused, :nesting if me.place == "nest"
    raise Refused, :not_hatched unless me.free?
    return { cards: [], last: true } if alone?
    found = Creature.find_by_sql([ CARDS, { me: me.id, genus: me.genus, first:, people:, round: ROUND, now: Time.current } ])
    owners = Player.where(id: found.map(&:owner_id)).index_by(&:id)
    view = View.new(@me)
    { cards: found.map { |c| c.as_seen.except(:place).merge(owner: view.person(owners[c.owner_id]), picked_you: c.picked_you, resting: c.cooling?) }, ready_at: me.cooling? ? me.ready_at : nil }
  end

  # Which of my creatures somebody picked and could nest with right now.
  def picked
    return [] if alone?
    Creature.find_by_sql([ PICKED, { mine: @me.id, now: Time.current } ]).map(&:id)
  end

  # For each friend, how many of their creatures could match with one of mine.
  def with_friends
    return {} if alone? || (ids = @me.friend_ids - @me.hidden_ids).empty?
    Creature.find_by_sql([ WITH_FRIENDS, { mine: @me.id, ids:, now: Time.current } ]).to_h { |r| [ r.owner_id, r.n ] }
  end

  private

  def alone? = @me.creatures.free.count < 2
  def people = ((@me.met_ids | @me.friend_ids) - @me.hidden_ids).presence || [ nil ]
end
