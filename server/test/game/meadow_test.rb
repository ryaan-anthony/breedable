require "test_helper"

class MeadowTest < ActiveSupport::TestCase
  def number = Player.maximum(:resident_number).to_i + 1
  def resident(**rest)
    player.tap { |p| p.update!(resident_number: number, last_wild_on: Date.current, **rest); creature(p, place: "walk", walk_order: 0) }
  end
  def started = player.tap { |p| p.update!(last_wild_on: Date.current); creature(p, place: "walk", walk_order: 0) }
  def meet(p) = View.new(p).meadow[:people].pluck(:id)

  test "only residents turn up, and never in two meadows at once (RES-001, RES-011)" do
    folk = Array.new(9) { resident }.map(&:id)
    others = Array.new(3) { started }
    a, b, c = others
    seen = others.map { |p| meet(p) }
    assert_equal [ 6, 3, 0 ], seen.map(&:size)
    assert_equal folk.sort, seen.flatten.sort
    assert_equal seen, others.map { |p| meet(p) }, "the same people stay a while"
    travel 51.minutes do
      assert_empty Visit.now
      assert_equal 6, meet(c).size
      assert_equal 3, meet(a).size
    end
    assert_raises(ActiveRecord::RecordNotUnique) { ApplicationRecord.transaction(requires_new: true) { 2.times { Visit.create!(guest_id: folk[0], host: b, leaves_at: 1.hour.from_now) } } }
  end

  test "residents keep each other company, and leave that for a player (RES-005)" do
    folk = Array.new(4) { resident }
    assert_equal 2, meet(folk[0]).size
    assert_empty meet(folk[0]) & meet(folk.find { |r| !Visit.exists?(guest_id: r.id) && r != folk[0] })
    assert_equal folk.map(&:id).sort, meet(started).sort
    assert_equal 1, Visit.distinct.count(:host_id)
  end

  test "someone who hasn't hatched an egg yet is in nobody's meadow (RES-012)" do
    player.update!(resident_number: number)
    assert_empty meet(started)
    resident
    assert_empty meet(player), "and has nobody in theirs"
  end

  test "a wave needs the same meadow, and waving back means you've met (ENC-003, ENC-043)" do
    a, r, far = started, resident, started
    [ a, r ].each { |p| p.update!(first_friend_paid: true) }
    refused(:not_near) { Play.new(a).wave(r.id) }
    meet(a)
    assert_equal({ met: false, friend: false }, Play.new(a).wave(r.id))
    refused(:waved_already) { Play.new(a).wave(r.id) }
    refused(:not_near) { Play.new(a).wave(far.id) }
    assert_equal [ a.id ], View.new(r).world[:waves].pluck(:id)
    travel 55.minutes do assert_equal({ met: true, friend: false }, Play.new(r).wave(a.id), "it can be answered after they part") end
    assert a.knows?(r) && !a.friend?(r)
    assert View.new(a).meadow[:people].find { |p| p[:id] == r.id }[:met]
    assert_empty Wave.all
    meet(a)
    assert_equal({ met: false, friend: false }, Play.new(a).wave(r.id), "they can wave again")
    befriend(a, r)
    refused(:already_friends) { Play.new(a).wave(r.id) }
  end

  test "a wave can make a first friend too, between players, residents or both (ONB-004, RES-006)" do
    a, r, s = started, resident, resident
    wave = ->(x, y) { Wave.create!(from: x, to: y, sent_at: Time.current); Play.new(y).wave(x.id) }
    wave.(a, r)
    assert_equal [ 2, 2 ], [ a, r ].map { |p| p.creatures.count }
    wave.(r, s)
    assert_equal [ 2, 2 ], [ r, s ].map { |p| p.creatures.count }, "r had a first friend already"
    assert r.friend?(s)
    fresh = resident
    wave.(a, fresh)
    assert a.friend?(fresh), "the first friend it ever had (ENC-043)"
    assert_equal 2, fresh.creatures.count
  end

  test "a wave fades, and nobody can keep waving (ENC-003)" do
    a, r = started, resident
    meet(a)
    Play.new(a).wave(r.id)
    travel 4.hours do
      assert_empty View.new(r).world[:waves]
      meet(a)
      refused(:waved_already) { Play.new(a).wave(r.id) }
      assert_equal({ met: false, friend: false }, Play.new(r).wave(a.id))
    end
    travel 25.hours do meet(a); Play.new(a).wave(r.id) end
  end

  test "players can find out who lives in Odd Acre; residents are never told anything (RES-008, RES-015)" do
    a, r, s = started, resident, resident
    [ r, s ].each { |x| Friendship.create!(Pair.of(a.id, x.id)) }
    Friendship.create!(Pair.of(r.id, s.id))
    assert View.new(a).meadow[:people].all? { |p| p[:lives_here] }
    assert View.new(a).world[:friends].all? { |p| p[:lives_here] }
    8.times { befriend(r, resident) }; 3.times { befriend(r, started) }
    kinds = View.new(r).meadow[:people].map { |p| Player.find(p[:id]).resident? }
    assert_operator kinds.count(true), :>, View::LOCALS, "no special treatment of either kind"
    [ View.new(r).meadow, View.new(r).world, View.new(s).meadow ].each { |v| assert_no_match(/lives_here|resident/, v.to_json) }
    assert_not View.new(started).person(a).key?(:lives_here)
  end

  test "blocking and erasing end a visit and any waves (ENC-034)" do
    a, r, s = started, resident, resident
    meet(a)
    Play.new(r).wave(a.id)
    Play.new(a).block(r.id)
    assert_equal [ s.id ], meet(a)
    assert_empty Wave.all
    refused(:not_found) { Play.new(a).wave(r.id) }
    Play.new(s).wave(a.id)
    Play.new(a).erase
    assert_equal [ 0, 0 ], [ Visit.count, Wave.count ]
  end

  test "more players means more residents (RES-011)" do
    before = Meadow.wanted
    3.times { player.update!(seen_at: Time.current) }
    player.update!(seen_at: 3.days.ago)
    resident(seen_at: Time.current)
    assert_equal before + 3 * Meadow::EACH, Meadow.wanted
  end

  test "the server keeps when someone last asked for a swap (RES-018)" do
    a, b = player, player
    befriend(a, b)
    Play.new(a).ask("trade", creature(a).id, creature(b).id)
    assert_in_delta Time.current, View.new(a.reload).world[:me][:asked_at], 5
    assert_nil b.reload.asked_at
  end

  test "friends are always in each other's meadow, but a friend's friend is not (ENC-031)" do
    a, b, c = started, started, started
    befriend(a, b); befriend(b, c)
    names = ->(p) { View.new(p.reload).meadow[:people].map { |q| q[:name] } }
    assert_equal [ a.name, c.name ].sort, names.(b).sort
    assert_equal [ b.name ], names.(a)
    assert_equal [ b.name ], names.(c)
    Play.new(b).block(a.id)
    assert_empty names.(a)
  end

  test "someone leaves the screen a little before a wave would miss them (ENC-003)" do
    a, r = started, resident
    v = Visit.create!(guest: r, host: a, leaves_at: 1.minute.from_now)
    assert_empty Meadow.new(a).people.where(id: r.id)
    assert_equal({ met: false, friend: false }, Play.new(a).wave(r.id))
    Wave.delete_all
    travel_to(v.leaves_at + 1) { refused(:not_near) { Play.new(a).wave(r.id) } }
  end

  test "each place to explore has its own residents, mostly the same ones, once the meadow has its visitors (ENC-039, RES-011)" do
    a = started.tap { |p| p.update!(places: Meadow::HAUNTS) }
    all = Array.new(40) { resident }
    seen = View.new(a).meadow[:people].group_by { |p| p[:place] }
    assert_equal({ "meadow" => 6, "cave" => 3, "lake" => 3, "snow" => 3 }, seen.transform_values(&:size))
    Meadow::HAUNTS.each_with_index { |h, i| assert seen[h].all? { |p| all.find { |r| r.id == p[:id] }.resident_number % 3 == i }, h }
    assert_equal 15, Visit.distinct.count(:guest_id)
    assert_equal seen, View.new(a).meadow[:people].group_by { |p| p[:place] }, "nobody hops around between looks"
    w = seen["cave"].first[:id]
    assert_equal({ met: false, friend: false }, Play.new(a).wave(w))
  end

  test "with few residents around, the meadow comes first and other players' meadows keep some to spare (ENC-039)" do
    a = started.tap { |p| p.update!(places: Meadow::HAUNTS) }
    Array.new(14) { resident }
    assert_equal({ "meadow" => 6 }, View.new(a).meadow[:people].map { |p| p[:place] }.tally)
  end

  test "friends see which place you are in while you play, and nobody else is told (ENC-031, ENC-039)" do
    a, b = started, started
    befriend(a, b)
    b.update!(places: %w[lake])
    Play.new(b).go("lake")
    place = -> { View.new(a.reload).meadow[:people].find { |p| p[:id] == b.id }[:place] }
    b.update!(seen_at: Time.current)
    assert_equal "lake", place.()
    b.update!(seen_at: 1.hour.ago)
    assert_equal "meadow", place.()
    refused(:not_found) { Play.new(b).go("nowhere") }
    r = resident
    b.update!(seen_at: Time.current)
    Visit.create!(guest: r, host: b, leaves_at: 1.hour.from_now)
    assert_equal [ "meadow" ], View.new(r).meadow[:people].map { |p| p[:place] }
  end

  test "when many play at once, every meadow gets its visitors before anyone lingers elsewhere (RES-011)" do
    players = Array.new(10) { started.tap { |p| p.update!(places: Meadow::HAUNTS) } }
    Array.new(64) { resident }
    players.each { |p| View.new(p).meadow }
    counts = players.map { |p| View.new(p).meadow[:people].count { |q| q[:place] == "meadow" } }
    assert_equal [ 6 ] * 10, counts
    assert_equal Visit.count, Visit.distinct.count(:guest_id)
  end

  test "visitors are people you don't know yet (ENC-031)" do
    a = started
    all = Array.new(9) { resident }
    all.first(4).each { |r| befriend(a, r) }
    new_faces = View.new(a.reload).meadow[:people].reject { |p| p[:friend] }
    assert_equal 5, new_faces.size
  end

  test "all residents together ask at most two things in any day of anyone (RES-018)" do
    a = started
    ask = -> { r = resident; befriend(a, r); Play.new(r).ask("trade", creature(r).id, creature(a).id) }
    ask.()
    travel 23.hours
    ask.()
    refused(:not_today) { ask.() }
    b = started
    befriend(a, b)
    assert Play.new(b).ask("trade", creature(b).id, creature(a).id), "people can always ask"
    travel 2.hours
    assert ask.(), "the first was a day ago by now"
    refused(:not_today) { ask.() }
  end

  test "residents leave alone whoever isn't answering them (RES-018)" do
    a = started
    ask = -> { r = resident; befriend(a, r); Play.new(r).ask("trade", creature(r).id, creature(a).id) }
    3.times.map { ask }.each { |f| f.(); travel 25.hours }
    refused(:not_today) { ask.() }
    b = started
    befriend(a, b)
    Play.new(a).decline(Play.new(b).ask("trade", creature(b).id, creature(a).id).id)
    refused(:not_today) { ask.() } # answering a person says nothing about residents
    travel 10.days
    refused(:not_today) { ask.() }
    travel 25.days
    assert ask.(), "a month later they try again"
  end

  test "a resident keeps its distance once someone ends their friendship, until they wave (RES-018)" do
    a, r = started, resident
    befriend(a, r)
    Play.new(a).unfriend(r.id)
    Visit.create!(guest: r, host: a, place: "meadow", leaves_at: 30.minutes.from_now)
    refused(:not_today) { Play.new(r).wave(a.id) }
    Play.new(a).wave(r.id)
    assert Play.new(r).wave(a.id)[:met]
    assert_empty Parting.all
    b = started
    befriend(a, b)
    Play.new(a).unfriend(b.id)
    assert_empty Parting.all, "only residents need telling"
    befriend(a, r = resident)
    Play.new(a).unfriend(r.id)
    assert_not_includes Meadow.new(a).people.map(&:id), r.id
    travel 31.days
    Visit.delete_all
    assert_includes Meadow.new(a).people.map(&:id), r.id, "a month later it may drop by again"
  end

  test "there are always more residents than anyone has befriended (RES-011)" do
    a = started
    a.update!(seen_at: Time.current)
    assert_equal 32, Meadow.wanted
    3.times { befriend(a, resident) }
    befriend(a, started)
    assert_equal 32 + 3, Meadow.wanted
    pals = a.friend_ids.select { |id| Player.find(id).resident? }
    Play.new(a).unfriend(pals[0])
    Play.new(a).block(pals[1])
    assert_equal 32 + 3, Meadow.wanted, "whoever stays away has to be made up for"
    a.update!(seen_at: 2.days.ago)
    assert_equal 24, Meadow.wanted
  end

  test "a no is an answer to residents, from the moment it's given (RES-018)" do
    a = started
    ask = -> { r = resident; befriend(a, r); Play.new(r).ask("trade", creature(r).id, creature(a).id) }
    ask.()
    travel 20.hours
    second = ask.()
    travel 5.hours
    ask.()
    travel 1.hour
    assert_equal 1, Play.new(a).decline(second.id)
    travel 25.hours
    3.times { assert ask.(); travel 25.hours }
    refused(:not_today) { ask.() }
  end

  test "someone with many friends costs no more questions than someone with few (TEC-016)" do
    a = started
    count = -> { n = 0; ActiveSupport::Notifications.subscribed(->(*) { n += 1 }, "sql.active_record") { View.new(Player.find(a.id)).world }; n }
    befriend(a, resident)
    count.()
    few = count.()
    5.times { befriend(a, resident) }
    assert_equal few, count.()
  end

  test "making friends with everyone in the meadow brings new faces, and the friends stay (RES-011)" do
    a = started
    30.times { resident }
    first = meet(a)
    met = Visit.where(host: a, place: "meadow").pluck(:guest_id)
    met.each { |id| befriend(a, Player.find(id)) }
    now = meet(a)
    assert_empty met - now
    assert_equal 6, (Visit.where(host: a, place: "meadow").pluck(:guest_id) - met).size
    assert_operator now.size, :>, first.size
  end

  test "many sociable players at once leave enough faces for a newcomer (RES-011)" do
    social = Array.new(10) { started.tap { |p| p.update!(seen_at: Time.current) } }
    top_up = -> { resident while Player.residents.count < Meadow.wanted }
    2.times do
      top_up.()
      social.each { |p| meet(p) }
      social.each { |p| Visit.where(host: p, place: "meadow").pluck(:guest_id).each { |id| p.friend_ids.include?(id) || befriend(p, Player.find(id)) } }
    end
    top_up.()
    fresh = started.tap { |p| p.update!(seen_at: Time.current) }
    top_up.()
    [ fresh, *social ].each { |p| meet(p) }
    [ fresh, *social ].each { |p| assert_equal 6, (Visit.where(host: p, place: "meadow").pluck(:guest_id) - p.friend_ids).size }
  end
end
