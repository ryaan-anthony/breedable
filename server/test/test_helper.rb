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
  # Two real friends who opened a grove together, each with one creature walking and one at home.
  def shared_grove(a = player, b = player)
    befriend(a, b)
    a.update!(places: %w[cave])
    [ a, b ].each { |p| creature(p, place: "walk", walk_order: 0) }
    x, y = creature(a), creature(b)
    g = Play.new(a).open_grove(b.id)
    Play.new(b).accept_invite(Invite.find_by!(circle: g, to: b).id)
    [ a.reload, b.reload, g, x, y ]
  end
  # Both say yes. The second one gets their egg back.
  def match(x, y) = Play.new(x.owner).pick(x.id, y.id, true) || Play.new(y.owner).pick(y.id, x.id, true)
  def offered(player) = Play.new(player).first_eggs.first.genus
  def refused(code, &) = assert_equal(code.to_s, assert_raises(Refused, &).code)
end
