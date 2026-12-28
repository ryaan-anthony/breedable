require "test_helper"

class PlayTest < ActiveSupport::TestCase
  test "starting gives one heirloom, once (ONB-001, GEN-016)" do
    p = player
    first, *rest = Play.new(p).start(offered(p))
    assert first.heirloom && rest.empty? && first.hatched?
    assert Genetics::HEIRLOOMS.any? { |s, g| first.slots[s] == [ g, g ] }
    refused(:already_started) { Play.new(p).start(offered(p)) }
  end

  test "the guide gives a second creature, once, then is gone (ONB-002, ONB-010)" do
    p = player
    refused(:no_guide) { Play.new(p).guide_egg }
    first, = Play.new(p).start(offered(p))
    guide = p.reload.guide
    assert guide.owner_id.nil? && guide.genus == first.genus && guide.species != first.species && !guide.related?(first)
    second = perform_enqueued_jobs { Play.new(p).guide_egg }
    assert second.hatched? && second.place == "walk" && second.generation == 1 && second.related?(first)
    slot = Genetics::HEIRLOOMS.map(&:first).find { |s| first.slots[s].uniq.size == 1 && Genetics::HEIRLOOMS.include?([ s, first.slots[s][0] ]) }
    assert second.slots[slot].include?(first.slots[slot][0]) || second.mutated.any?
    assert_equal [ 2, nil, 1 ], [ p.creatures.count, p.reload.guide_id, first.reload.descendants ]
    assert_not first.cooling?
    assert_empty View.new(p).world[:friends]
    refused(:no_guide) { Play.new(p).guide_egg }
  end

  test "a first friend can breed with a new player right away (ONB-002)" do
    a, b, circle, x, y = shared_circle
    Play.new(a).start(offered(a))
    second = Play.new(a.reload).guide_egg
    y.update!(genus: second.genus, species: second.species)
    Play.new(a).move(second.id, "circle", circle_id: circle.id)
    assert Play.new(a).ask("breed", second.id, y.id)
  end

  test "erasing works while the guide is still around (REL-003)" do
    p = player
    Play.new(p).start(offered(p))
    Play.new(p.reload).erase
    assert_not Player.exists?(p.id)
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
    assert_equal [ [ fresh.id, "Snozzle", 0, "home", false ] ], eggs.map { |e| [ e.owner_id, e.species, e.generation, e.place, e.opened ] }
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
    a, b, circle, = shared_circle
    Play.new(a).block(b.id)
    assert_not a.friend?(b)
    refused(:code_expired) { befriend(a, b) }
    [ [ a, b ], [ b, a ] ].each { |me, other| assert_not_includes View.new(me).circle(circle).to_json, other.name }
    Play.new(b).unblock(a.id)
    assert a.hidden_from?(b)
    Play.new(a).unblock(b.id)
    assert_not a.hidden_from?(b)
  end

  test "invitations spread only through friends, and nobody owns a circle (CIR-002, CIR-010, CIR-036)" do
    a, b, circle, = shared_circle
    c = player
    refused(:not_friends) { Play.new(a).invite(circle.id, c.id) }
    befriend(b, c)
    refused(:not_found) { Play.new(c).invite(circle.id, b.id) }
    i = Play.new(b).invite(circle.id, c.id)
    refused(:not_found) { Play.new(a).accept_invite(i.id, a.creatures.first.id) }
    Play.new(c).accept_invite(i.id, creature(c).id)
    assert_equal b.name, View.new(a).circle(circle)[:members].find { |m| m[:id] == c.id }[:brought_by][:name]
    assert_not a.friend?(c)
    refused(:already_member) { Play.new(b).invite(circle.id, a.id) if befriend(a, b) }
  end

  test "a circle's name can't be made up (CIR-033)" do
    a = player
    ticket = Play.new(player).circle_names.first[:ticket]
    [ "x", ticket ].each { |t| refused(:name_expired) { Play.new(a).start_circle(t, creature(a).id) } }
  end

  test "a creature lives in one place, and the last one out leaves the circle only when asked (CIR-005, CIR-006, CIR-034)" do
    a, _, circle, x, = shared_circle
    refused(:last_in_circle) { Play.new(a).move(x.id, "home") }
    assert_equal circle.id, x.reload.circle_id
    second = Play.new(a).start_circle(Play.new(a).circle_names.first[:ticket], creature(a).id)
    refused(:last_in_circle) { Play.new(a).move(x.id, "circle", circle_id: second.id) }
    Play.new(a).move(x.id, "home", leave: true)
    assert_not a.in_circle?(circle)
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

  test "a trade swaps owners and places, and cancels other asks (TRD-001, TRD-002, TRD-006, TRD-008, TRD-010)" do
    a, b, circle, x, y = shared_circle
    mine = b.showcase.first
    Play.new(a).list(x.id, true)
    r = Play.new(b).ask("trade", mine.id, x.id)
    refused(:already_asking) { Play.new(b).ask("trade", mine.id, x.id) }
    other = Play.new(b).ask("trade", y.id, x.id)
    refused(:not_found) { Play.new(b).accept(r.id) }
    Play.new(a).accept(r.id)
    assert_equal [ b.id, "walk", nil, false ], x.reload.values_at(:owner_id, :place, :circle_id, :listed)
    assert_equal [ a.id, "circle", circle.id ], mine.reload.values_at(:owner_id, :place, :circle_id)
    assert_equal "revoked", other.reload.status
    refused(:not_found) { Play.new(a).accept(r.id) }
    h = creature(a, heirloom: true)
    refused(:heirloom) { Play.new(a).ask("trade", h.id, y.id) }
  end

  test "asks expire and can be declined or revoked (TRD-006, BRD-009)" do
    a, b, _, x, y = shared_circle
    r = Play.new(b).ask("trade", y.id, x.id)
    travel(25.hours) { refused(:not_found) { Play.new(a).accept(r.id) }; assert Play.new(b).ask("trade", y.id, x.id) }
    Request.live.each { |q| Play.new(a).decline(q.id) }
    r = Play.new(b).ask("trade", y.id, x.id)
    Play.new(a).revoke(r.id)
    assert_equal "open", r.reload.status
    Play.new(b).revoke(r.id)
    assert_equal "revoked", r.reload.status
  end

  test "the first egg and the guide look nothing alike, and neither does the second egg (GEN-019, GEN-020)" do
    20.times do
      me = player
      play = Play.new(me)
      mine = play.start(play.first_eggs.first.genus).first
      guide = me.reload.guide
      a, b = [ mine, guide ].map { |c| Genetics.looks(c.slots, c.species) }
      assert a.zip(b).none? { |x, y| x == y }
      assert_equal [ 2, 2 ], [ mine.version, guide.version ]
      assert_equal guide.slots, Genetics.varied(guide.seed)
      c = play.guide_egg
      [ a, b ].each { |p| assert_not Genetics.alike?(Genetics.looks(c.slots, c.species), p, true) }
    end
  end

  test "breeding gives each player their own egg and follows every rule (BRD-001 to BRD-011, CIR-034)" do
    a, b, circle, x, y = shared_circle
    r = Play.new(a).ask("breed", x.id, y.id)
    perform_enqueued_jobs { assert_equal 1, Play.new(b).accept(r.id).size }
    eggs = Creature.where(parent_a: x)
    assert_equal [ a.id, b.id ].sort, eggs.map(&:owner_id).sort
    assert eggs.all? { |e| e.novel && e.generation == 1 && e.circle_id == circle.id && !e.hatched? }
    assert_not_equal eggs[0].seed, eggs[1].seed
    assert_equal 2, x.reload.descendants
    e = eggs.first
    assert_equal e.slots, Genetics.breed(x.slots, y.slots, x.species, y.species, e.seed, novel: true)[:slots]
    assert_in_delta 4.hours.from_now, x.ready_at, 5
    refused(:resting) { Play.new(a).ask("breed", x.id, y.id) }
    travel 6.minutes do assert eggs.reload.all?(&:hatched?); eggs.each { |g| g.update!(opened: true) }; refused(:related) { Play.new(a).ask("breed", *eggs.sort_by { |g| g.owner_id == a.id ? 0 : 1 }.map(&:id)) } end
    travel 5.hours do
      r = Play.new(a).ask("breed", x.id, y.id)
      Play.new(b).accept(r.id)
      assert_not Creature.order(:created_at).last.novel
      assert_in_delta 7.hours.from_now, x.reload.ready_at, 5
    end
    z = creature(a, place: "circle", circle_id: circle.id, genus: "Bobbin", species: "Moombo")
    refused(:different_family) { Play.new(a).ask("breed", z.id, creature(b, place: "circle", circle_id: circle.id).id) }
    Friendship.delete_all
    refused(:not_found) { Play.new(a).ask("breed", creature(a).id, creature(b).id) } # not friends: only inside the circle
    refused(:not_in_circle) { Play.new(a).ask("breed", creature(a).id, creature(b, place: "circle", circle_id: circle.id).id) }
  end

  test "friends trade and breed anywhere, near or apart, with no circle (ENC-031, BRD-006, TRD-003)" do
    a, b = player, player
    befriend(a, b)
    x, x2, y, y2 = creature(a, place: "walk", walk_order: 0), creature(a), creature(b, place: "walk", walk_order: 0), creature(b)
    eggs = Play.new(b).accept(Play.new(a).ask("breed", x.id, y.id).id)
    assert_equal [ [ b.id, "home" ] ], eggs.map { |e| [ e.owner_id, e.place ] }
    r = Play.new(a).ask("trade", x2.id, y.id)
    assert_nil r.circle_id
    Play.new(b).accept(r.id)
    assert_equal [ [ b.id, "walk", 0 ], [ a.id, "home", nil ] ], [ x2, y ].map { |c| c.reload.then { [ c.owner_id, c.place, c.walk_order ] } }
    r = Play.new(a).ask("trade", y.id, y2.id)
    Play.new(b).unfriend(a.id)
    refused(:not_found) { Play.new(b).accept(r.id) }
    refused(:not_found) { Play.new(a).ask("trade", y.id, y2.id) }
    befriend(a, b)
    r = Play.new(a).ask("trade", y.id, y2.id)
    Play.new(b).block(a.id)
    assert_equal "revoked", r.reload.status
  end

  test "a creature left in a circle can be swapped with a friend outside it, and nobody drops out (CIR-006, TRD-003)" do
    a, b, circle, x, = shared_circle
    c = player
    befriend(a, c)
    z = creature(c)
    Play.new(a).accept(Play.new(c).ask("trade", z.id, x.id).id)
    assert_equal [ a.id, "circle", circle.id ], z.reload.then { [ z.owner_id, z.place, z.circle_id ] }
    assert_equal [ c.id, "home", nil ], x.reload.then { [ x.owner_id, x.place, x.circle_id ] }
    assert a.reload.in_circle?(circle) && !c.reload.in_circle?(circle)
  end

  test "gifts go to a friend anywhere, never the last one walking (TRD-004, TRD-005)" do
    a, b = player, player
    befriend(a, b)
    walk, home = creature(a, place: "walk", walk_order: 0), creature(a)
    refused(:last_walker) { Play.new(a).give(walk.id, b.id) }
    Play.new(a).give(home.id, b.id)
    assert_equal [ b.id, "home" ], home.reload.then { [ home.owner_id, home.place ] }
    second = creature(a, place: "walk", walk_order: 1)
    Play.new(a).give(walk.id, b.id)
    assert_equal 0, second.reload.walk_order, "someone always walks in front"
    refused(:not_found) { Play.new(b).give(home.id, player.id) }
  end

  test "a friend's creatures can be seen wherever they live, but not which circles they are in or what hasn't hatched (ENC-031)" do
    a, b, _, x, = shared_circle
    creature(a, opened: false)
    seen = View.new(b).friend(a.id)[:creatures]
    assert_equal a.creatures.where(opened: true).pluck(:id).sort, seen.map { |c| c[:id] }.sort
    assert_includes seen.map { |c| c[:id] }, x.id
    assert_empty seen.flat_map(&:keys) & %i[place circle_id listed]
    assert_raises(Refused) { View.new(player).friend(a.id) }
  end

  test "a code shown inside a circle brings whoever scans it there (ENC-004, CIR-010)" do
    a, _, circle, = shared_circle
    c = player.tap { |p| p.update!(last_wild_on: Date.current) }
    z = creature(c)
    r = Play.new(c).scan(Play.new(a).code(circle.id))
    assert_equal [ a, circle ], r.values_at(:friend, :circle)
    assert_not c.in_circle?(circle), "one creature still has to move in (CIR-006)"
    Play.new(c).accept_invite(Invite.find_by!(circle:, to: c).id, z.id)
    assert c.reload.in_circle?(circle)
    refused(:not_found) { Play.new(player).code(circle.id) }
    assert_nil Play.new(player).scan(Play.new(a).code)[:circle]
  end

  test "breeding requests between the same two players wait longer each time (BRD-005)" do
    a, b, circle, = shared_circle
    ask = -> { Play.new(a).ask("breed", creature(a, place: "circle", circle_id: circle.id).id, creature(b, place: "circle", circle_id: circle.id).id) }
    ask.call
    t = Time.current
    travel_to(t + 29.minutes) { refused(:too_soon) { ask.call } }
    travel_to(t + 31.minutes) { ask.call }
    travel_to(t + 80.minutes) { refused(:too_soon) { ask.call } }
    travel_to(t + 95.minutes) { ask.call }
    travel_to(t + 5.days) { ask.call }
    travel_to(t + 5.days + 31.minutes) { ask.call }
  end

  test "gifts stay in the circle and wait a week (TRD-004, TRD-005, TRD-008)" do
    a, b, circle, x, = shared_circle
    refused(:last_in_circle) { Play.new(a).give(x.id, b.id) }
    extra = creature(a, place: "circle", circle_id: circle.id)
    refused(:not_found) { Play.new(a).give(extra.id, player.id) }
    Play.new(a).give(extra.id, b.id)
    assert_equal [ b.id, circle.id ], extra.reload.values_at(:owner_id, :circle_id)
    refused(:gifted_lately) { Play.new(b).give(extra.id, a.id) }
  end

  test "erasing a player removes them and keeps family history (REL-003)" do
    a, b, circle, x, y = shared_circle
    Play.new(b).accept(Play.new(a).ask("breed", x.id, y.id).id)
    Play.new(a).erase
    assert_not Player.exists?(a.id)
    assert x.reload.released_at && x.owner_id.nil?
    assert_equal [ b.id ], View.new(b).circle(circle)[:members].pluck(:id)
  end
end

class ReviewTest < ActiveSupport::TestCase
  test "your own two can breed if they aren't family (BRD-004)" do
    p = player
    a, b = creature(p, place: "walk", walk_order: 0), creature(p)
    eggs = perform_enqueued_jobs { Play.new(p).breed_own(a.id, b.id) }
    assert_equal [ [ p.id, "home", 1 ] ], eggs.map { |e| [ e.owner_id, e.place, e.generation ] }
    refused(:resting) { Play.new(p).breed_own(a.id, b.id) }
    refused(:not_found) { Play.new(player).breed_own(a.id, b.id) }
    assert_equal 1, a.reload.descendants
    CountDescendantsJob.perform_now(eggs.map(&:id))
    assert_equal 1, a.reload.descendants
  end

  test "a request can't be accepted after a block (ENC-034)" do
    a, b, _, x, y = shared_circle
    r = Play.new(b).ask("trade", y.id, x.id)
    Block.create!(player: a, blocked: b)
    refused(:not_found) { Play.new(a).accept(r.id) }
  end

  test "one member's crowd never hides another's creatures (CIR-037)" do
    a, b, circle, x, = shared_circle
    70.times { creature(b, place: "circle", circle_id: circle.id, listed: true) }
    seen = View.new(a).circle(circle)
    assert_includes seen[:residents].pluck(:id), x.id
    assert_equal View::EACH, seen[:residents].count { |c| c[:owner_id] == b.id }
    pages = [ 0, 60 ].map { |n| View.new(a).member(circle, b.id, after: n) }
    assert_equal [ 71, [ true, false ] ], [ pages.flat_map { |g| g[:creatures].pluck(:id) }.uniq.size, pages.pluck(:more) ]
    assert seen[:table_more]
    refused(:not_found) { View.new(a).member(circle, player.id) }
  end

  test "every egg waits to be opened by whoever it belongs to, and a swapped one is already open" do
    a = player
    Play.new(a).start(Play.new(a).first_eggs.first.genus)
    first = a.creatures.sole
    assert_not first.as_mine[:opened]
    Play.new(a).open(first.id)
    assert first.reload.as_mine[:opened]
    child = Play.new(a.reload).guide_egg
    assert_not child.opened
    assert_not_includes first.as_seen.keys, :opened
    raw = creature(a, hatches_at: 5.minutes.from_now)
    assert_equal "not_hatched", assert_raises(Refused) { Play.new(a).open(raw.id) }.code.to_s
    assert_equal "not_found", assert_raises(Refused) { Play.new(player).open(first.id) }.code.to_s
    a, b, _, x, y = shared_circle
    [ x, y ].each { |c| c.update!(opened: false) }
    refused(:not_hatched) { Play.new(a).ask("trade", x.id, y.id) } # nobody spoils a hatching
    y.update!(opened: true)
    Play.new(b).accept(Play.new(a).ask("trade", x.id, y.id).id)
    assert [ x, y ].all? { |c| c.reload.opened }
  end
end
