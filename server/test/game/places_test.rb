require "test_helper"

class PlacesTest < ActiveSupport::TestCase
  def started = player.tap { |p| p.update!(last_wild_on: Date.current); creature(p, place: "walk", walk_order: 0) }
  def resident = player.tap { |p| p.update!(resident_number: Player.maximum(:resident_number).to_i + 1, last_wild_on: Date.current); creature(p, place: "walk", walk_order: 0) }
  def beat(p) = Play.new(p.reload).beat
  # Plays until a place is due, and says how many minutes that took.
  def play_on(p, by: 40.seconds, most: 60_000)
    most.times { travel by; d = beat(p); return [ d, p.reload.played / 60.0 ] if d }
    nil
  end

  test "places open one at a time by active play: lake, then snow, then cave (ONB-012)" do
    p, r = started, resident
    befriend(p, r)
    refused(:not_found) { Play.new(p).go("lake") }
    refused(:not_found) { Play.new(p).discover("lake", r.id) }
    [ [ "lake", 30..41 ], [ "snow", 180..241 ], [ "cave", 480..721 ] ].each do |place, range|
      # Jump near the time, as if they had played this long.
      p.reload.update!(played: [ p.played, (range.min - 5) * 60 ].max)
      assert_nil beat(p)
      due, at = play_on(p)
      assert_equal place, due
      assert_includes range, at
      refused(:not_found) { Play.new(p.reload).discover((Meadow::HAUNTS - [ place ] - p.places).first || "nowhere", r.id) }
      Play.new(p).discover(place, r.id)
      assert_nil beat(p), "time to look around before the next"
      Play.new(p).go(place)
    end
    assert_nil play_on(p, most: 50), "that's all of them"
  end

  test "everyone's own moment, and not on a date or while the phone is away (ONB-012)" do
    p = started
    p.update!(played: 29 * 60)
    travel 3.days
    assert_nil beat(p)
    20.times { travel 5.minutes; assert_nil beat(p) }
    assert_operator p.reload.played, :<=, 29 * 60
    20.times { beat(p) }
    assert_operator p.reload.played, :<=, 29 * 60 + 2, "asking more often doesn't help"
    times = Array.new(12) { q = started; q.update!(played: 30 * 60 - 1); play_on(q).last.round }
    assert_operator times.uniq.size, :>, 3
  end

  test "not now means later, after some more play (ONB-012)" do
    p, r = started, resident
    befriend(p, r)
    p.update!(played: 41 * 60)
    beat(p)
    assert_equal "lake", beat(p)
    Play.new(p).not_now
    refused(:not_found) { Play.new(p.reload).discover("lake", r.id) }
    due, at = play_on(p)
    assert_equal "lake", due
    assert_includes 46..51, at
  end

  test "a real friend takes you to the cave at once, and to wherever they have been (ENC-044)" do
    p, f, r, stranger = started, started, resident, started
    befriend(p, f); befriend(p, r)
    refused(:not_friends) { Play.new(p).discover("cave", stranger.id) }
    refused(:not_found) { Play.new(p).discover("cave", r.id) }
    refused(:not_found) { Play.new(p).discover("snow", f.id) }
    f.update!(places: %w[snow])
    assert_equal %w[snow], View.new(p).world[:friends].find { |q| q[:id] == f.id }[:places]
    assert_not View.new(p).world[:friends].find { |q| q[:id] == r.id }.key?(:places)
    assert_not_includes View.new(r).world.to_json, "\"places\":[\"snow\""
    Play.new(p).discover("snow", f.id)
    assert_equal %w[cave snow], Play.new(p).discover("cave", f.id).places.sort
    assert_equal "lake", play_on(p.tap { |q| q.update!(played: 41 * 60) }).first, "the lake still comes in its own time"
  end

  test "neighbors only turn up in places you know (ENC-039)" do
    p = started
    40.times { resident }
    assert_equal [ "meadow" ], View.new(p).meadow[:people].pluck(:place).uniq
    p.update!(places: %w[lake])
    assert_equal({ "meadow" => 6, "lake" => 3 }, View.new(p).meadow[:people].pluck(:place).tally)
  end

  test "a grove takes a real friend, the way to the cave, and is the same one every time (CIR-040)" do
    a, b, r = started, started, resident
    befriend(a, b); befriend(a, r)
    refused(:not_found) { Play.new(a).open_grove(b.id) }
    Play.new(a).discover("cave", b.id)
    refused(:not_friends) { Play.new(a).open_grove(r.id) }
    refused(:not_friends) { Play.new(r).open_grove(a.id) }
    refused(:not_friends) { Play.new(a).open_grove(player.id) }
    g = Play.new(a).open_grove(b.id)
    assert_equal g, Play.new(a).open_grove(b.id)
    i = View.new(b).world[:invites].sole
    assert_equal [ a.id, g.id ], [ i[:from][:id], i[:grove][:id] ]
    refused(:not_found) { Play.new(r).accept_invite(i[:id]) }
    Play.new(b).accept_invite(i[:id])
    assert_equal %w[cave], b.reload.places
    assert_equal g, Play.new(b).open_grove(a.id)
    refused(:not_friends) { Play.new(a).invite(g.id, r.id) }
    refused(:already_member) { Play.new(a).invite(g.id, b.id) }
  end

  test "invitations spread only through real friends, and nobody owns a grove (CIR-002, CIR-036, CIR-041)" do
    a, b, g, = shared_grove
    c = started
    refused(:not_friends) { Play.new(a).invite(g.id, c.id) }
    befriend(b, c)
    refused(:not_found) { Play.new(c).invite(g.id, b.id) }
    i = Play.new(b).invite(g.id, c.id)
    refused(:not_found) { Play.new(a).accept_invite(i.id) }
    Play.new(c).accept_invite(i.id)
    seen = View.new(a).grove(g)
    assert_equal [ 3, [ [ b.id, true, true ], [ c.id, false, false ] ] ], [ seen[:people], seen[:members].map { |m| m.values_at(:id, :friend, :met) } ]
    Play.new(a).leave_grove(g.id)
    assert_equal 2, View.new(b).grove(g)[:people]
  end

  test "only those who share a grove are told someone is in it (CIR-040, ENC-039)" do
    a, b, g, = shared_grove
    c = started
    befriend(a, c)
    a.update!(seen_at: Time.current)
    Play.new(a).go(g.id)
    refused(:not_found) { Play.new(c).go(g.id) }
    place = ->(p) { View.new(p.reload).meadow[:people].find { |q| q[:id] == a.id }[:place] }
    assert_equal [ g.id, "meadow" ], [ place.(b), place.(c) ]
    assert View.new(b).grove(g)[:members].sole[:inside]
  end

  test "a code shown inside a grove brings whoever scans it there (ENC-004)" do
    a, _, g, = shared_grove
    c = started
    r = Play.new(c).scan(Play.new(a).code(g.id))
    assert_equal [ a, g ], r.values_at(:friend, :circle)
    Play.new(c).accept_invite(Invite.find_by!(circle: g, to: c).id)
    assert c.reload.in_circle?(g)
    refused(:not_found) { Play.new(player).code(g.id) }
    assert_nil Play.new(player).scan(Play.new(a).code)[:circle]
  end

  test "the pool makes a first egg glow, once, and not through the family (CIR-042)" do
    a, b, g, x, y = shared_grove
    refused(:not_found) { Play.new(a).dip(x.id, g.id) } # not here with you
    Play.new(a).move(x.id, "walk")
    refused(:not_found) { Play.new(a).dip(x.id, g.id) } # only whoever leads
    Play.new(a).move(x.id, "walk", order: 0)
    refused(:not_found) { Play.new(a).dip(x.id, player.id) }
    assert Play.new(a).dip(x.id, g.id).as_mine[:dipped]
    refused(:not_today) { Play.new(a.reload).dip(x.id, g.id) }
    match(x, y)
    assert_equal({ a.id => true, b.id => false }, Creature.where(opened: false).to_h { |e| [ e.owner_id, e.glows ] })
    assert_not x.reload.dipped
    travel 1.day
    glows = Array.new(200) { c = creature(a, dipped: true); match(c, creature(b)); a.creatures.order(:created_at, :id).where(parent_a: c).or(a.creatures.where(parent_b: c)).sole.glows }
    assert_in_delta 50, glows.count(true), 25
  end

  test "doors nobody came through are offered again, and a blocked friend isn't in there any more (CIR-040, ENC-034)" do
    a, b, c = started, started, started
    [ b, c ].each { |f| befriend(a, f) }
    a.update!(places: %w[cave])
    groves = [ b, c, b ].map { |f| Play.new(a.reload).open_grove(f.id).tap { Play.new(f).decline_invite(Invite.find_by!(to: f).id) } }
    assert_equal 1, groves.uniq.size
    a, b, g, = shared_grove
    Play.new(a).block(b.id)
    assert_equal 1, View.new(a).grove(g)[:people]
    refused(:not_found) { Play.new(a).dip(a.creatures.find_by!(place: "walk").id, g.id) }
  end

  test "people who played before this version can still start over (REL-003)" do
    a, b = started, started
    ApplicationRecord.connection.execute("insert into pair_waits (id,low_id,high_id,step,last_at,created_at,updated_at) values (gen_random_uuid(),'#{[ a.id, b.id ].min}','#{[ a.id, b.id ].max}',0,now(),now(),now())")
    Play.new(a).erase
    assert_not Player.exists?(a.id)
  end
end
