class Player < ApplicationRecord
  has_many :creatures, foreign_key: :owner_id
  belongs_to :guide, class_name: "Creature", optional: true
  has_many :memberships
  has_many :circles, through: :memberships

  # The program that plays residents proves itself with a key the server also has. Without one set, there are no residents.
  def self.resident_key?(key) = ENV["RESIDENTS_KEY"].to_s.size >= 32 && key.is_a?(String) && ActiveSupport::SecurityUtils.secure_compare(digest(key), digest(ENV["RESIDENTS_KEY"]))

  def self.digest(key) = Digest::SHA256.hexdigest(key)

  def friend_ids = Friendship.where(low_id: id).pluck(:high_id) + Friendship.where(high_id: id).pluck(:low_id)
  def friend?(other) = Friendship.exists?(Pair.of(id, other.id))
  # Silent and mutual (ENC-034).
  def hidden_ids = Block.where(player_id: id).pluck(:blocked_id) + Block.where(blocked_id: id).pluck(:player_id)
  def hidden_from?(other) = Block.where(player_id: id, blocked_id: other.id).or(Block.where(player_id: other.id, blocked_id: id)).exists?
  def in_circle?(circle) = memberships.exists?(circle:)
  def showcase = creatures.where(place: "walk").order(:walk_order)
end
