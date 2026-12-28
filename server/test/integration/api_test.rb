require "test_helper"

class ApiTest < ActionDispatch::IntegrationTest
  def join
    key = SecureRandom.urlsafe_base64(32)
    post "/v1/players", params: { key: }, as: :json
    assert_response :created
    [ key, response.parsed_body["me"] ]
  end
  def offer(key) = call(key, :get, "me/eggs")["eggs"].first["genus"]
  def call(key, verb, path, **params)
    send(verb, "/v1/#{path}", params: params.presence, as: :json, headers: { "Authorization" => "Bearer #{key}" })
    response.body.presence && response.parsed_body
  end

  test "two phones play the whole loop" do
    a, a_me = join
    b, = join
    [ a, b ].each do |k|
      call(k, :post, "me/start", genus: offer(k))
      assert_response :created
    end
    r = call(b, :post, "code/scan", code: call(a, :post, "code")["code"])
    assert_equal a_me["name"], r["friend"]["name"]
    extra = ->(k) { call(k, :get, "me")["creatures"].last["id"] }
    circle = call(a, :post, "circles", ticket: call(a, :get, "circle_names")["names"][0]["ticket"], creature_id: extra[a])
    assert_response :created
    call(a, :post, "circles/#{circle['id']}/invites", player_id: call(a, :get, "me")["friends"][0]["id"])
    call(b, :post, "invites/#{call(b, :get, 'me')['invites'][0]['id']}/accept", creature_id: extra[b])
    seen = call(b, :get, "circles/#{circle['id']}")
    assert_equal 2, seen["people"]
    theirs = seen["residents"].find { |c| c["owner_id"] == a_me["id"] }
    call(a, :post, "creatures/#{theirs['id']}/open")
    call(a, :post, "creatures/#{theirs['id']}/table")
    assert_equal [ theirs["id"] ], call(b, :get, "circles/#{circle['id']}")["table"].pluck("id")
    mine = call(b, :get, "me")["creatures"].find { |c| !c["heirloom"] }
    call(b, :post, "creatures/#{mine['id']}/open")
    ask = call(b, :post, "requests", kind: "trade", offered_id: mine["id"], wanted_id: theirs["id"])
    call(a, :post, "requests/#{ask['id']}/accept")
    assert_response :ok
    assert_includes call(b, :get, "me")["creatures"].pluck("id"), theirs["id"]
    call(a, :delete, "me")
    assert_response :no_content
    call(a, :get, "me")
    assert_response :unauthorized
  end

  test "the egg you pick is the one that hatches, however often you look (ONB-001, CRE-007)" do
    key, = join
    eggs = call(key, :get, "me/eggs")["eggs"]
    assert_equal 3, eggs.pluck("genus").uniq.size
    call(key, :post, "me/start", genus: (Genetics::SPECIES.keys - eggs.pluck("genus")).first); assert_response :unprocessable_entity
    eggs.each { |e| assert_equal %w[genus looks], e.keys.sort; assert_equal %w[color], e["looks"].keys }
    assert_equal eggs, call(key, :get, "me/eggs")["eggs"]
    first = call(key, :post, "me/start", genus: eggs[1]["genus"])["creatures"][0]
    assert_equal eggs[1]["looks"]["color"], first["looks"]["color"]
    assert first["heirloom"]
    assert_equal [], call(key, :get, "me/eggs")["eggs"]
    others = Array.new(8) { call(join[0], :get, "me/eggs")["eggs"].to_s }
    assert_operator others.uniq.size, :>, 4
  end

  test "the app can call from inside a phone, and everyone it hears about has a face" do
    options "/v1/me", headers: { "Origin" => "capacitor://localhost", "Access-Control-Request-Headers" => "authorization" }
    assert_response :no_content
    assert_equal "*", response.headers["access-control-allow-origin"]
    a, a_me = join
    b, = join
    [ a, b ].each { |k| call(k, :post, "me/start", genus: offer(k)); assert_equal "*", response.headers["access-control-allow-origin"] }
    call(b, :post, "code/scan", code: call(a, :post, "code")["code"])
    friend = call(b, :get, "me")["friends"][0]
    assert_equal a_me["id"], friend["id"]
    assert_equal call(a, :get, "me")["creatures"].find { |c| c["heirloom"] }["id"], friend["showcase"][0]["id"]
    get "/v1/me"
    assert_response :unauthorized
    assert_equal "*", response.headers["access-control-allow-origin"], "so the app can read why"
  end

  test "one replaceable key plays every resident, and only that key (RES-002, RES-016)" do
    as = ->(k, n, verb, path, **body) { send(verb, "/v1/#{path}", params: body.presence, as: :json, headers: { "Authorization" => "Bearer #{k}", "Resident" => n }.compact); response.status }
    old, fresh = "r" * 40, "n" * 40
    assert_equal 401, as[old, nil, :post, "residents"], "no key set, no residents"
    ENV["RESIDENTS_KEY"] = old
    assert_equal 401, as["x" * 40, nil, :post, "residents"]
    2.times { assert_equal 201, as[old, nil, :post, "residents"] }
    as[old, nil, :get, "residents"]
    assert_equal [ 1, 2 ], response.parsed_body["numbers"]
    assert_equal 200, as[old, "1", :get, "me"]
    who = response.parsed_body["me"]["id"]
    assert_no_match(/resident|lives_here/, response.body)
    ENV["RESIDENTS_KEY"] = fresh
    assert_equal 401, as[old, "1", :get, "me"]
    assert_equal 200, as[fresh, "1", :get, "me"]
    assert_equal who, response.parsed_body["me"]["id"], "a new key, the same resident"
    [ "3", "0", "-1", "1 or 1=1", "" ].each { |n| assert_equal 401, as[fresh, n, :get, "me"], n }
    key, me = join
    assert_equal 401, as[key, "1", :get, "me"], "a phone can't play one"
    assert_equal 401, as[key, nil, :get, "residents"]
    assert_equal 401, as[fresh, nil, :get, "me"]
    assert_not Player.find(me["id"]).resident?
    as[key, nil, :post, "me/start", genus: offer(key)]
    as[key, nil, :get, "meadow"]
    assert_equal({ "people" => [] }, response.parsed_body)
  ensure
    ENV.delete("RESIDENTS_KEY")
  end

  test "hidden genes, keys and family owners never leave the server (GEN-015, COL-010, PRV-004)" do
    a, b, circle, x, y = shared_circle
    x.update!(slots: x.slots.merge("tail" => %w[Stub Lantern], "aura" => %w[None Aurora]))
    out = [ View.new(b).circle(circle), View.new(a).world ].to_json
    assert_not_includes out, "Lantern"
    assert_includes View.new(b).circle(circle)[:residents].find { |c| c[:id] == x.id }[:hides], "tail"
    %w[key_digest seed parent slots mutated seen_at].each { |w| assert_not_includes out, "\"#{w}" }
  end

  test "every door needs a key, and bad input is refused (QLT-003, QLT-005)" do
    Rails.application.routes.routes.filter_map { |r| [ r.verb.downcase, r.path.spec.to_s.sub("(.:format)", "").gsub(/:\w*id/, SecureRandom.uuid) ] if r.path.spec.to_s.start_with?("/v1") }.reject { |_, p| p == "/v1/players" }.each do |verb, path|
      send(verb, path, as: :json)
      assert_response :unauthorized, "#{verb} #{path}"
    end
    post "/v1/players", params: { key: "short" }, as: :json
    assert_response :unprocessable_entity
    a, = join
    call(a, :post, "requests/1;drop/accept"); assert_response :not_found
    call(a, :post, "me/start", genus: { "$ne" => 1 }); assert_response :unprocessable_entity
    call(a, :post, "requests"); assert_response :bad_request
  end

  test "an unchanged circle costs nothing to check again (TEC-014)" do
    key, me = join
    p = Player.find(me["id"])
    creature(p, place: "walk", walk_order: 0)
    c = Play.new(p).start_circle(Play.new(p).circle_names.first[:ticket], creature(p).id)
    call(key, :get, "circles/#{c.id}")
    get "/v1/circles/#{c.id}", headers: { "Authorization" => "Bearer #{key}", "If-None-Match" => response.headers["ETag"] }
    assert_response :not_modified
  end
end

class RaceTest < ActiveSupport::TestCase
  self.use_transactional_tests = false
  teardown { ApplicationRecord.connection.execute("truncate players, circles cascade") }

  test "accepting twice at once trades only once (QLT-003, TRD-001)" do
    a, b, _, x, y = shared_circle
    r = Play.new(b).ask("trade", y.id, x.id)
    results = Array.new(4) { Thread.new { ApplicationRecord.connection_pool.with_connection { Play.new(Player.find(a.id)).accept(r.id); :ok } rescue $!.class.name } }.map(&:value)
    assert_equal 1, results.count(:ok), results.inspect
    assert_equal [ b.id, a.id ], [ x.reload.owner_id, y.reload.owner_id ]
  end
end

class BlockedPageTest < ActionDispatch::IntegrationTest
  test "a block holds however the ID is written (ENC-034)" do
    a, b, circle, = shared_circle
    key = SecureRandom.urlsafe_base64(32)
    b.update!(key_digest: Player.digest(key))
    Play.new(a).block(b.id)
    [ a.id, a.id.upcase ].each { |id| get "/v1/circles/#{circle.id}/members/#{id}", headers: { "Authorization" => "Bearer #{key}" }; assert_response :not_found }
  end
end

class FreshnessTest < ActionDispatch::IntegrationTest
  test "a circle is fresh after every change someone could notice (TEC-014)" do
    a, b, circle, x, y = shared_circle
    key = SecureRandom.urlsafe_base64(32)
    a.update!(key_digest: Player.digest(key))
    tag = nil
    peek = -> { get "/v1/circles/#{circle.id}", headers: { "Authorization" => "Bearer #{key}", "If-None-Match" => tag.to_s }; tag = response.headers["ETag"]; response.status }
    peek.call
    assert_equal 304, peek.call
    extra = creature(b)
    { move_in: -> { Play.new(b).move(extra.id, "circle", circle_id: circle.id) }, move_out: -> { Play.new(b).move(extra.id, "home") }, showcase: -> { Play.new(b).move(extra.id, "walk", order: 0) },
      list: -> { Play.new(b).list(y.id, true) }, block: -> { Play.new(a).block(b.id) }, unblock: -> { Play.new(a).unblock(b.id) }, bred: -> { Play.new(b).accept(Play.new(a).ask("breed", x.id, y.id).id) } }.each { |what, act| act.call; assert_equal 200, peek.call, what }
    travel(6.minutes) { assert_equal 200, peek.call, "hatched" }
    Play.new(b).erase
    assert_equal 200, peek.call, "erased"
    assert_not_includes response.body, b.name
  end
end

class TimingTest < ActiveSupport::TestCase
  self.use_transactional_tests = false
  teardown { ApplicationRecord.connection.execute("truncate players, circles cascade") }

  def together(*acts) = acts.map { |act| Thread.new { ApplicationRecord.connection_pool.with_connection { act.call } rescue nil } }.each(&:join)

  test "a block wins every race (ENC-034, CIR-006)" do
    12.times do
      a, b, circle, x, y = shared_circle
      extra = creature(a, place: "circle", circle_id: circle.id)
      fresh = ->(p) { Play.new(Player.find(p.id)) }
      code = fresh[b].code
      together(-> { fresh[b].ask("trade", y.id, x.id) }, -> { fresh[a].scan(code) }, -> { fresh[a].block(b.id) }, -> { fresh[a].give(extra.id, b.id) }, -> { fresh[b].move(y.id, "home", leave: true) })
      assert_not a.friend?(b)
      assert_empty Request.live.where(from: b, to: a)
      assert_empty Creature.where(owner: b, circle:) unless b.in_circle?(circle)
    end
  end

  test "the residents' program hears who is waiting for an answer (RES-019)" do
    old, ENV["RESIDENTS_KEY"] = ENV["RESIDENTS_KEY"], "w" * 40
    get "/v1/residents/waiting"
    assert_response :unauthorized
    hear = -> { get "/v1/residents/waiting", headers: { "Authorization" => "Bearer #{'w' * 40}" }; response.parsed_body }
    assert_equal({ "waves" => [], "asks" => [] }, hear.())
    key, me = join
    r = Player.create!(key_digest: "resident:x", name: Names.player, resident_number: 7)
    Wave.create!(from_id: me["id"], to: r, sent_at: Time.current)
    Wave.create!(from: r, to_id: me["id"], sent_at: Time.current)
    first = hear.()
    assert_equal [ 7 ], first["waves"].map(&:first)
    assert_equal first, hear.(), "the same name every time, so it is answered once"
  ensure
    ENV["RESIDENTS_KEY"] = old
  end
end
