ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

class ActiveSupport::TestCase
  parallelize(workers: 1)
  include ActiveJob::TestHelper

  def player = Player.create!(key_digest: SecureRandom.hex, name: "P#{SecureRandom.hex(5)}")
  def creature(owner, slots = nil, **rest)
    seed = Genetics.seed
    Creature.create!({ owner:, genus: "Peeper", species: "Quizzle", slots: slots || Genetics.wild(seed), seed:, version: 1, hatches_at: 1.hour.ago, place: "home" }.merge(rest))
  end
  def befriend(a, b) = Play.new(b).scan(Play.new(a).code)
  # Two friends sharing a circle, one creature each inside and one walking.
  def shared_circle(a = player, b = player)
    befriend(a, b)
    [ a, b ].each { |p| creature(p, place: "walk", walk_order: 0) }
    x, y = creature(a), creature(b)
    c = Play.new(a).start_circle(Play.new(a).circle_names.first[:ticket], x.id)
    i = Play.new(a).invite(c.id, b.id)
    Play.new(b).accept_invite(i.id, y.id)
    [ a, b, c, x.reload, y.reload ]
  end
  def offered(player) = Play.new(player).first_eggs.first.genus
  def refused(code, &) = assert_equal(code.to_s, assert_raises(Refused, &).code)
end
