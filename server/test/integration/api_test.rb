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
    friend = call(a, :get, "me")["friends"][0]["id"]
    call(a, :post, "me/places", place: "snow", player_id: friend); assert_response :not_found
    assert_equal %w[cave], call(a, :post, "me/places", place: "cave", player_id: friend)["places"]
    assert_equal({ "due" => nil }, call(a, :post, "me/beat"))
    grove = call(a, :post, "groves", friend_id: friend)
    assert_response :created
    call(b, :post, "invites/#{call(b, :get, 'me')['invites'][0]['id']}/accept")
    assert_equal 2, call(b, :get, "groves/#{grove['id']}")["people"]
    call(b, :patch, "me/place", place: grove["id"]); assert_response :no_content

    # Each has a Peeper to match with and another one to swap.
    [ a_me["id"], friend ].each { |id| Player.find(id).creatures.update_all(opened: true) }
    x, y = [ a_me["id"], friend ].map { |id| creature(Player.find(id)).id }
    call(a, :post, "creatures/#{x}/dip", grove_id: grove["id"]); assert_response :not_found
    assert_includes call(a, :get, "creatures/#{x}/cards")["cards"].pluck("id"), y
    assert_operator call(a, :get, "friends")["matches"][friend], :>=, 1
    assert_nil call(a, :post, "creatures/#{x}/picks", card_id: y, yes: true)["egg"]
    egg = call(b, :post, "creatures/#{y}/picks", card_id: x, yes: true)["egg"]
    assert_equal [ x, y ].sort, egg["parents"].pluck("id").sort
    travel(6.minutes) { call(b, :post, "creatures/#{egg['id']}/open"); assert_response :ok }
    z, w = [ a_me["id"], friend ].map { |id| creature(Player.find(id)).id }
    ask = call(b, :post, "requests", kind: "trade", offered_id: w, wanted_id: z)
    call(a, :post, "requests/#{ask['id']}/accept")
    assert_response :ok
    assert_includes call(b, :get, "me")["creatures"].pluck("id"), z
    call(b, :delete, "groves/#{grove['id']}"); assert_response :no_content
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
    a, b, grove, x, y = shared_grove
    x.update!(slots: x.slots.merge("tail" => %w[Stub Lantern], "aura" => %w[None Aurora]))
    card = Deck.new(b).cards(y.id)
    assert_includes card[:cards].find { |c| c[:id] == x.id }[:hides], "tail"
    match(x, y)
    out = [ card, View.new(b).friend(a.id), View.new(b).grove(grove), View.new(a).world, View.new(b).world ].to_json
    assert_not_includes out, "Lantern"
    %w[key_digest seed parent_a_id slots mutated seen_at played beat_at].each { |w| assert_not_includes out, "\"#{w}\"" }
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

  test "the residents' program hears who is waiting for an answer (RES-019)" do
    old, ENV["RESIDENTS_KEY"] = ENV["RESIDENTS_KEY"], "w" * 40
    get "/v1/residents/waiting"
    assert_response :unauthorized
    hear = -> { get "/v1/residents/waiting", headers: { "Authorization" => "Bearer #{'w' * 40}" }; response.parsed_body }
    assert_equal({ "waves" => [], "asks" => [], "picks" => [] }, hear.())
    key, me = join
    r = Player.create!(key_digest: "resident:x", name: Names.player, resident_number: 7)
    Wave.create!(from_id: me["id"], to: r, sent_at: Time.current)
    Wave.create!(from: r, to_id: me["id"], sent_at: Time.current)
    first = hear.()
    assert_equal [ 7 ], first["waves"].map(&:first)
    p = Player.find(me["id"])
    Meeting.create!(Pair.of(p.id, r.id))
    mine, theirs = [ p, r ].map { |o| creature(o, genus: "Bobbin", species: "Moombo", place: "walk", walk_order: 0); creature(o) }
    Play.new(p).pick(mine.id, theirs.id, true)
    first = hear.()
    assert_equal [ 7 ], first["picks"].map(&:first)
    assert_equal first, hear.(), "the same name every time, so it is answered once"
  ensure
    ENV["RESIDENTS_KEY"] = old
  end
end

class RaceTest < ActiveSupport::TestCase
  self.use_transactional_tests = false
  teardown { ApplicationRecord.connection.execute("truncate players, circles, creatures, meetings, picks, friendships, waves, requests cascade") }

  test "accepting twice at once trades only once (QLT-003, TRD-001)" do
    a, b, _, x, y = shared_grove
    r = Play.new(b).ask("trade", y.id, x.id)
    results = Array.new(4) { Thread.new { ApplicationRecord.connection_pool.with_connection { Play.new(Player.find(a.id)).accept(r.id); :ok } rescue $!.class.name } }.map(&:value)
    assert_equal 1, results.count(:ok), results.inspect
    assert_equal [ b.id, a.id ], [ x.reload.owner_id, y.reload.owner_id ]
  end
end

class BlockedPageTest < ActionDispatch::IntegrationTest
  test "a block holds however the ID is written (ENC-034)" do
    a, b, grove, = shared_grove
    key = SecureRandom.urlsafe_base64(32)
    b.update!(key_digest: Player.digest(key))
    Play.new(a).block(b.id)
    head = { "Authorization" => "Bearer #{key}" }
    [ a.id, a.id.upcase ].each { |id| get "/v1/friends/#{id}/creatures", headers: head; assert_response :unprocessable_entity }
    get "/v1/groves/#{grove.id.upcase}", headers: head
    assert_empty response.parsed_body["members"]
  end
end

class TimingTest < ActiveSupport::TestCase
  self.use_transactional_tests = false
  teardown { ApplicationRecord.connection.execute("truncate players, circles, creatures, meetings, picks, friendships, waves, requests cascade") }

  def together(*acts) = acts.map { |act| Thread.new { ApplicationRecord.connection_pool.with_connection { act.call } rescue nil } }.each(&:join)
  def fresh(p) = Play.new(Player.find(p.id))

  test "a block wins every race (ENC-034)" do
    12.times do
      a, b, _, x, y = shared_grove
      code = fresh(b).code
      together(-> { fresh(b).ask("trade", y.id, x.id) }, -> { fresh(a).scan(code) }, -> { fresh(a).pick(x.id, y.id, true) }, -> { fresh(a).block(b.id) }, -> { fresh(b).pick(y.id, x.id, true) })
      assert_not a.friend?(b)
      assert_empty Request.live.where(from: b, to: a)
      assert_equal [ 0, 0 ], [ Meeting.where(Pair.of(a.id, b.id)).count, Pick.touching([ x.id, y.id ]).count ]
    end
  end

  test "however many pick at once, a creature gets one match (BRD-015, QLT-003)" do
    6.times do
      a = player
      2.times { creature(a) }
      x = creature(a)
      others = Array.new(4) { b = player; befriend(a, b); creature(b); [ b, creature(b) ] }
      others.each { |_, c| Play.new(a).pick(x.id, c.id, true) }
      together(*others.flat_map { |b, c| [ -> { fresh(b).pick(c.id, x.id, true) } ] * 2 })
      assert_equal [ 2, 1 ], [ Creature.where(generation: 1).where("parent_a_id = :x or parent_b_id = :x", x: x.id).count, x.reload.breeds ]
      assert_equal 3, Pick.where(to: x, yes: true).count, "the rest are kept"
    end
  end
end
