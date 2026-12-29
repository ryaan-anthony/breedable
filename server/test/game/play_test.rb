require "test_helper"

class PlayTest < ActiveSupport::TestCase
  test "starting gives one heirloom, once (ONB-001, GEN-016)" do
    p = player
    first, *rest = Play.new(p).start(offered(p))
    assert first.heirloom && rest.empty? && first.hatched?
    assert Genetics::HEIRLOOMS.any? { |s, g| first.slots[s] == [ g, g ] }
    refused(:already_started) { Play.new(p).start(offered(p)) }
  end

  test "a resident waves at a new player, and the first friend brings the second creature (ONB-002, ONB-010)" do
    p, r = player, player
    r.update!(resident_number: 1, last_wild_on: Date.current)
    creature(r, place: "walk", walk_order: 0)
    first, = Play.new(p).start(offered(p))
    assert_equal [ [ r.id, p.id ] ], Wave.live.pluck(:from_id, :to_id)
    assert_equal [ r.id ], View.new(p).world[:waves].map { |w| w[:id] }
    assert Play.new(p).wave(r.id)[:friend]
    second = p.creatures.where.not(id: first.id).sole
    assert second.hatched? && second.place == "walk" && second.generation.zero?
    assert_equal [ first.id, second.id ], p.creatures.where(place: "walk").order(:walk_order).ids
    assert_not first.reload.cooling?
  end

  test "a new player starts fine with nobody around, and residents aren't greeted (ONB-010)" do
    p = player
    assert_equal 1, Play.new(p).start(offered(p)).size
    other = player.tap { |x| x.update!(resident_number: 1) }
    Play.new(other).start(offered(other))
    assert_empty Wave.all
  end

  test "friends are made by a fresh code, and never by an old or your own one (ENC-004, ENC-008)" do
    a, b, c = player, player, player
    refused(:own_code) { Play.new(a).scan(Play.new(a).code) }
    code = Play.new(a).code
    assert_not_includes code + Base64.decode64(code) + code.split("--").map { |x| Base64.decode64(x) }.join, a.id
    assert_equal a, Play.new(b).scan(code)[:friend]
    assert a.friend?(b)
    old = Play.new(a).code
    travel(31.seconds) { refused(:code_expired) { Play.new(player).scan(old) } }
  end

  test "a first friend brings an egg like one of theirs, only to whoever is new to having friends (ONB-004, ONB-006, ONB-007)" do
    old, pal, fresh, later = Array.new(4) { player }
    creature(old, genus: "Bobbin", species: "Snozzle"); creature(pal, genus: "Bobbin", species: "Snozzle")
    creature(old, species: "Glimpy", hatches_at: 1.minute.from_now); creature(old, species: "Ogglet", opened: false)
    befriend(old, pal)
    egg, = eggs = befriend(old, fresh)[:eggs]
    assert_equal [ [ fresh.id, "Snozzle", 0, "walk", false ] ], eggs.map { |e| [ e.owner_id, e.species, e.generation, e.place, e.opened ] }
    assert egg.hatched? && old.creatures.none? { |c| c.related?(egg) }
    assert_empty befriend(pal, fresh)[:eggs], "once per player"
    Play.new(fresh).unfriend(old.id)
    assert_empty befriend(old, fresh)[:eggs], "not again by starting over with a friend"
    assert_equal [ later.id ], befriend(fresh, later)[:eggs].map(&:owner_id)
  end

  test "two players who are each other's first friend both get one, and nobody loses theirs to an empty home (ONB-004)" do
    a, b, empty = player, player, player
    creature(a, species: "Quizzle"); creature(b, genus: "Bobbin", species: "Snozzle")
    assert_equal [ empty.id ], befriend(empty, a)[:eggs].map(&:owner_id)
    assert_not a.reload.first_friend_paid
    assert_equal({ a.id => "Snozzle", b.id => "Quizzle" }, befriend(a, b)[:eggs].to_h { |e| [ e.owner_id, e.species ] })
  end

  test "blocking is silent, mutual and only undone by the one who blocked (ENC-034)" do
    a, b, grove, = shared_grove
    Play.new(a).block(b.id)
    assert_not a.friend?(b)
    refused(:code_expired) { befriend(a, b) }
    [ [ a, b ], [ b, a ] ].each { |me, other| assert_not_includes View.new(me).grove(grove).to_json, other.name }
    Play.new(b).unblock(a.id)
    assert a.hidden_from?(b)
    Play.new(a).unblock(b.id)
    assert_not a.hidden_from?(b)
  end

  test "three walk with you, one always does, and you pick who leads (ENC-006)" do
    p = player
    four = Array.new(4) { creature(p) }
    four.each { |c| Play.new(p).move(c.id, "walk") }
    assert_equal [ four[0], four[1], four[3] ], p.showcase.to_a
    Play.new(p).move(four[3].id, "walk", order: 0)
    assert_equal [ four[3], four[0], four[1] ], p.showcase.to_a
    [ four[3], four[0] ].each { |c| Play.new(p).move(c.id, "home") }
    refused(:last_walker) { Play.new(p).move(four[1].id, "home") }
  end

  test "a swap trades owners and places, and cancels other asks (TRD-001, TRD-002, TRD-006, TRD-008)" do
    a, b = player, player
    befriend(a, b)
    x, _, mine, y = creature(a), creature(a, place: "walk", walk_order: 0), creature(b, place: "walk", walk_order: 0), creature(b)
    r = Play.new(b).ask("trade", mine.id, x.id)
    refused(:already_asking) { Play.new(b).ask("trade", mine.id, x.id) }
    refused(:bad_kind) { Play.new(b).ask("breed", y.id, x.id) }
    other = Play.new(b).ask("trade", y.id, x.id)
    refused(:not_found) { Play.new(b).accept(r.id) }
    Play.new(a).accept(r.id)
    assert_equal [ b.id, "walk", 0 ], x.reload.values_at(:owner_id, :place, :walk_order)
    assert_equal [ a.id, "home", nil ], mine.reload.values_at(:owner_id, :place, :walk_order)
    assert_equal "revoked", other.reload.status
    refused(:not_found) { Play.new(a).accept(r.id) }
    refused(:heirloom) { Play.new(a).ask("trade", creature(a, heirloom: true).id, y.id) }
    r = Play.new(a).ask("trade", mine.id, y.id)
    Play.new(b).unfriend(a.id)
    refused(:not_found) { Play.new(b).accept(r.id) }
    refused(:not_found) { Play.new(a).ask("trade", mine.id, y.id) }
  end

  test "someone you've met can swap while you're together, but not from afar (TRD-003)" do
    a, b, grove, x, = shared_grove
    c = player
    befriend(b, c)
    z = creature(c)
    refused(:not_found) { Play.new(a).ask("trade", x.id, z.id) }
    Play.new(c).accept_invite(Play.new(b).invite(grove.id, c.id).id)
    refused(:not_found) { Play.new(a).ask("trade", x.id, z.id) } # in the same grove, but they haven't waved
    assert_equal({ met: false, friend: false }, Play.new(a).wave(c.id))
    assert_equal({ met: true, friend: false }, Play.new(c).wave(a.id))
    r = Play.new(a).ask("trade", x.id, z.id)
    Play.new(c).accept(r.id)
    assert_equal [ c.id, a.id ], [ x.reload.owner_id, z.reload.owner_id ]
    assert_not a.friend?(c), "real friends are only made in person (CIR-002)"
    Play.new(a).leave_grove(grove.id)
    refused(:not_found) { Play.new(a).ask("trade", z.id, x.id) }
  end

  test "asks expire and can be declined or revoked (TRD-006)" do
    a, b = player, player
    befriend(a, b)
    x, y = creature(a), creature(b)
    r = Play.new(b).ask("trade", y.id, x.id)
    travel(25.hours) { refused(:not_found) { Play.new(a).accept(r.id) }; assert Play.new(b).ask("trade", y.id, x.id) }
    Request.live.each { |q| Play.new(a).decline(q.id) }
    r = Play.new(b).ask("trade", y.id, x.id)
    Play.new(a).revoke(r.id)
    assert_equal "open", r.reload.status
    Block.create!(player: a, blocked: b)
    refused(:not_found) { Play.new(a).accept(r.id) }
    Play.new(b).revoke(r.id)
    assert_equal "revoked", r.reload.status
  end

  test "gifts go to a friend, once a week, never the last one walking (TRD-004, TRD-005, TRD-008)" do
    a, b = player, player
    befriend(a, b)
    walk, home = creature(a, place: "walk", walk_order: 0), creature(a)
    refused(:last_walker) { Play.new(a).give(walk.id, b.id) }
    Play.new(a).give(home.id, b.id)
    assert_equal [ b.id, "home" ], home.reload.values_at(:owner_id, :place)
    refused(:gifted_lately) { Play.new(b).give(home.id, a.id) }
    second = creature(a, place: "walk", walk_order: 1)
    Play.new(a).give(walk.id, b.id)
    assert_equal 0, second.reload.walk_order, "someone always walks in front"
    refused(:not_found) { Play.new(a).give(second.id, player.id) }
  end

  test "a friend's creatures can be seen wherever they live, but not where or what hasn't hatched (ENC-031)" do
    a, b, _, x, = shared_grove
    creature(a, opened: false)
    x.update!(place: "nest")
    seen = View.new(b).friend(a.id)[:creatures]
    assert_equal a.creatures.where(opened: true).pluck(:id).sort, seen.pluck(:id).sort
    assert_equal [ x.id ], seen.select { |c| c[:nesting] }.pluck(:id)
    assert_empty seen.flat_map(&:keys) & %i[place opened ready_at]
    assert_raises(Refused) { View.new(player).friend(a.id) }
  end

  test "erasing a player removes them and keeps family history (REL-003)" do
    a, b, grove, x, y = shared_grove
    match(x, y)
    Play.new(a).erase
    assert_not Player.exists?(a.id)
    assert x.reload.released_at && x.owner_id.nil?
    assert_empty View.new(b).grove(grove)[:members]
    assert_equal [ 0, 0, 0 ], [ Meeting, Pick, Invite ].map(&:count)
    travel(6.minutes) { assert Play.new(b).open(b.creatures.find_by!(opened: false).id).opened }
    Play.new(b).erase
    assert_equal 0, Circle.count, "a grove with nobody left closes"
  end

  test "every egg waits to be opened by whoever it belongs to, and a swapped one is already open" do
    a = player
    Play.new(a).start(offered(a))
    first = a.creatures.sole
    assert_not first.as_mine[:opened]
    Play.new(a).open(first.id)
    assert first.reload.as_mine[:opened]
    assert_not_includes first.as_seen.keys, :opened
    refused(:not_hatched) { Play.new(a).open(creature(a, hatches_at: 5.minutes.from_now).id) }
    refused(:not_found) { Play.new(player).open(first.id) }
    b = player
    befriend(a, b)
    x, y = creature(a, opened: false), creature(b, opened: false)
    refused(:not_hatched) { Play.new(a).ask("trade", x.id, y.id) } # nobody spoils a hatching
    y.update!(opened: true)
    Play.new(b).accept(Play.new(a).ask("trade", x.id, y.id).id)
    assert [ x, y ].all? { |c| c.reload.opened }
  end
end
