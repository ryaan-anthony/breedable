require "test_helper"

class MatchTest < ActiveSupport::TestCase
  # Two players who have met, with one walking and one of the same family each.
  def couple(a = player, b = player)
    Play.new(a).send(:meet, b)
    [ a, b ].each { |p| p.creatures.exists? || creature(p, genus: "Bobbin", species: "Moombo", place: "walk", walk_order: 0) }
    [ a, b, creature(a), creature(b) ]
  end
  def cards(c) = Deck.new(c.owner).cards(c.id)[:cards]
  def ids(c) = cards(c).pluck(:id)

  test "the cards are the free creatures of everyone you've met, of the same family and not related (BRD-001, BRD-004, BRD-014)" do
    a, b, x, y = couple
    stranger = player
    2.times { creature(stranger) }
    [ { genus: "Bobbin", species: "Moombo" }, { opened: false }, { hatches_at: 1.minute.from_now }, { place: "nest" } ].each { |o| creature(b, **o) }
    mum = creature(b)
    kid = creature(b, parent_a: mum)
    grandkid = creature(a, parent_a: kid, parent_b: creature(b, genus: "Bobbin", species: "Moombo"))
    assert_equal [ y.id, mum.id, kid.id ].sort, ids(x).sort
    assert_equal [ y.id ], ids(grandkid), "not its parent or its grandparent"
    assert_equal [ x.id ], ids(mum)
    assert_equal [ x.id, grandkid.id ].sort, ids(creature(b, parent_a: mum)).sort, "an uncle's side is far enough"
    Play.new(a).block(b.id)
    assert_empty ids(x)
    assert_empty ids(y)
  end

  test "a card says who and what, nothing about where or whether they said no (BRD-014, BRD-015, GEN-015)" do
    a, b, x, y = couple
    card = cards(x).sole
    assert_equal({ id: b.id, name: b.name }, card[:owner])
    assert_empty card.keys & %i[place opened ready_at slots seed]
    Play.new(b).pick(y.id, x.id, false)
    assert_equal card.except(:picked_you), cards(x).sole.except(:picked_you)
    assert_equal [ false ], cards(x).pluck(:picked_you)
    Play.new(a).pick(x.id, y.id, true)
    assert_empty Creature.where(parent_a: x)
  end

  test "two yeses make a nest for each, at home, and an egg for both (BRD-002, BRD-007, BRD-008, BRD-011, BRD-016)" do
    a, b, x, y = couple
    assert_nil Play.new(a).pick(x.id, y.id, true)
    assert_empty ids(x), "you don't get asked twice"
    assert_equal [ true ], cards(y).pluck(:picked_you)
    assert_equal [ y.id ], View.new(b).world[:picked]
    egg = perform_enqueued_jobs { Play.new(b).pick(y.id, x.id, true) }
    eggs = Creature.where(parent_a: [ x, y ])
    assert_equal [ a.id, b.id ].sort, eggs.map(&:owner_id).sort
    assert eggs.all? { |e| e.novel && e.generation == 1 && e.place == "nest" && !e.hatched? } && egg.owner_id == b.id
    assert_not_equal eggs[0].seed, eggs[1].seed
    e = eggs.first
    assert_equal e.slots, Genetics.breed(e.parent_a.slots, e.parent_b.slots, e.parent_a.species, e.parent_b.species, e.seed, novel: true)[:slots]
    assert_equal %w[nest nest], [ x, y ].map { |c| c.reload.place }
    assert_equal 2, x.descendants
    assert_in_delta 4.hours.from_now, x.ready_at, 5
    refused(:nesting) { Deck.new(a).cards(x.id) }
    refused(:nesting) { Play.new(a).move(x.id, "walk") }
    seen = View.new(b).world[:creatures].find { |c| c[:id] == egg.id }
    assert_equal [ [ x.id, false ], [ y.id, true ] ].sort, seen[:parents].map { |p| [ p[:id], p[:mine] ] }.sort
    refused(:not_hatched) { Play.new(b).open(egg.id) }
    travel 6.minutes do
      Play.new(b).open(egg.id)
      assert_equal %w[home home nest], [ egg, y, x ].map { |c| c.reload.place }
      assert_not View.new(b).world[:creatures].any? { |c| c[:parents] }
    end
    travel 5.hours do
      Play.new(a).open(a.creatures.find_by!(opened: false).id)
      match(x.reload, y.reload)
      assert_not Creature.order(:created_at).last.novel
      assert_in_delta 7.hours.from_now, x.reload.ready_at, 5
    end
  end

  test "the first to pick back gets the match, and the others wait at the front of the next round (BRD-015)" do
    a, b, x, y = couple
    c, d = player, player
    z, w = couple(a, c).last, couple(a, d).last
    [ y, z, w ].each { |t| assert_nil Play.new(a).pick(x.id, t.id, true) }
    assert Play.new(c).pick(z.id, x.id, true)
    assert_nil Play.new(b).pick(y.id, x.id, true), "it is nesting already, so this waits"
    travel 6.minutes do
      Play.new(a).open(a.creatures.find_by!(opened: false).id)
      assert_empty View.new(a).world[:picked], "it still needs its rest"
      assert_not_includes ids(x.reload), y.id
    end
    travel 5.hours do
      20.times { creature(b) }
      assert_equal [ x.id ], View.new(a).world[:picked]
      front = cards(x).first
      assert_equal [ y.id, true ], front.values_at(:id, :picked_you)
      assert_not_includes ids(x), w.id, "still only one-sided"
      assert Play.new(a).pick(x.id, y.id, true)
      assert Pick.exists?(from: x, to: w, yes: true)
    end
  end

  test "a resting creature can swipe, but nests only once it's rested (BRD-002, BRD-016)" do
    a, b, x, y = couple
    x.update!(ready_at: 1.hour.from_now, breeds: 1)
    assert_equal [ y.id ], ids(x)
    assert Deck.new(a).cards(x.id)[:ready_at]
    assert_nil match(x, y)
    assert_empty ids(x)
    travel 2.hours do
      assert_equal [ [ y.id, true ] ], cards(x).map { |c| c.values_at(:id, :picked_you) }
      assert Play.new(b).pick(y.id, x.id, true), "either of them can finish it"
    end
  end

  test "a card passed over comes round again after a day (BRD-015)" do
    a, _, x, y = couple
    Play.new(a).pick(x.id, y.id, false)
    assert_empty ids(x)
    travel(25.hours) { assert_equal [ y.id ], ids(x) }
  end

  test "the last free creature can't match, so somebody always walks with you (BRD-016)" do
    a, b, x, y = couple
    b.creatures.where.not(id: y.id).delete_all
    y.update!(place: "walk", walk_order: 0)
    assert_empty ids(x)
    assert_equal({ cards: [], last: true }, Deck.new(b).cards(y.id))
    assert_nil match(x, y)
    home = creature(b, genus: "Bobbin", species: "Moombo")
    assert_equal [ y.id ], ids(x), "both picks are still there"
    assert Play.new(a).pick(x.id, y.id, true)
    assert_equal [ "walk", 0 ], home.reload.values_at(:place, :walk_order)
  end

  test "picks go with a swap, a goodbye or a block (BRD-015, ENC-034)" do
    a, b, x, y = couple
    pick = -> { Play.new(a).pick(x.id, y.id, true) }
    befriend(a, b)
    pick.()
    Play.new(b).accept(Play.new(a).ask("trade", x.id, y.id).id)
    assert_equal 0, Pick.count
    Play.new(a).accept(Play.new(b).ask("trade", x.id, y.id).id)
    pick.()
    Play.new(a).unfriend(b.id)
    assert_equal 0, Pick.count
    refused(:not_found) { pick.() }
    refused(:not_found) { Play.new(player).pick(x.id, y.id, true) }
    refused(:not_found) { Play.new(a).pick(y.id, x.id, true) }
  end

  test "nests have no limit, and a match cancels what was asked for either creature (COL-016, TRD-006)" do
    a, b = player, player
    befriend(a, b)
    [ a, b ].each { |p| creature(p, place: "walk", walk_order: 0) }
    15.times { match(creature(a), creature(b)) }
    assert_equal 15, a.creatures.where(place: "nest", opened: false).count
    x, y = creature(a), creature(b)
    r = Play.new(a).ask("trade", creature(a).id, y.id)
    match(x, y)
    assert_equal "revoked", r.reload.status
    refused(:nesting) { Play.new(a).ask("trade", creature(a).id, y.id) }
    refused(:nesting) { Play.new(b).give(y.id, a.id) }
    refused(:nesting) { Play.new(b).release(y.id) }
  end

  test "a match with a resident puts them on your friends list, one with a real player doesn't (ENC-043, CIR-002)" do
    a, r, x, y = couple
    r.update!(resident_number: 1)
    match(x, y)
    assert a.friend?(r)
    a, b, x, y = couple
    match(x, y)
    assert_not a.friend?(b)
  end

  test "each friend shows how many of theirs could match, for dozens of friends in one go (ENC-045)" do
    a = player
    [ creature(a, place: "walk", walk_order: 0), creature(a) ]
    pals = Array.new(30) { player.tap { |p| Friendship.create!(Pair.of(a.id, p.id)); creature(p, place: "walk", walk_order: 0); creature(p, genus: "Bobbin", species: "Moombo") } }
    creature(pals[0])
    n = 0
    seen = ActiveSupport::Notifications.subscribed(->(*) { n += 1 }, "sql.active_record") { View.new(a).friends[:matches] }
    assert_equal [ 2, 1, 30 ], [ seen[pals[0].id], seen[pals[1].id], seen.size ]
    assert_operator n, :<, 14
  end

  test "someone who came for one creature finds it on top, if it is one of the cards (ENC-032)" do
    a, b, x, y = couple
    60.times { creature(b) }
    8.times { assert_equal y.id, Deck.new(a).cards(x.id, first: y.id)[:cards].first[:id] }
    stranger = creature(player)
    assert_not_includes Deck.new(a).cards(x.id, first: stranger.id)[:cards].pluck(:id), stranger.id
  end

  test "opening an old egg doesn't wake a parent that sits on another one (BRD-016)" do
    a, b, x, y = couple
    old = creature(a, parent_a: x, generation: 1, opened: false, place: "nest")
    match(x, creature(b))
    Play.new(a).open(old.id)
    assert_equal %w[nest home], [ x, old ].map { |c| c.reload.place }
  end
end
