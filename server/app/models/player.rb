class Player < ApplicationRecord
  has_many :creatures, foreign_key: :owner_id
  self.ignored_columns += [ "guide_id" ]   # nobody reads it since ONB-010 changed. The next migration can drop it
  has_many :memberships
  has_many :circles, through: :memberships

  scope :residents, -> { where.not(resident_number: nil) }
  scope :people, -> { where(resident_number: nil) }
  def resident? = resident_number.present?

  # One key plays every resident. It says nothing about who they are, so it can be replaced any time (RES-016). Without one, nobody can play them.
  def self.resident_key?(key) = ENV["RESIDENTS_KEY"].to_s.size >= 32 && key.is_a?(String) && ActiveSupport::SecurityUtils.secure_compare(digest(key), digest(ENV["RESIDENTS_KEY"]))

  def self.digest(key) = Digest::SHA256.hexdigest(key)

  def friend_ids = Friendship.where(low_id: id).pluck(:high_id) + Friendship.where(high_id: id).pluck(:low_id)
  def friend?(other) = Friendship.exists?(Pair.of(id, other.id))
  # Everyone they've waved with. Friends always count (ENC-043).
  def met_ids = Meeting.where(low_id: id).pluck(:high_id) + Meeting.where(high_id: id).pluck(:low_id)
  def knows?(other) = Meeting.exists?(Pair.of(id, other.id)) || friend?(other)
  # Silent and mutual (ENC-034).
  def hidden_ids = Block.where(player_id: id).pluck(:blocked_id) + Block.where(blocked_id: id).pluck(:player_id)
  def hidden_from?(other) = Block.where(player_id: id, blocked_id: other.id).or(Block.where(player_id: other.id, blocked_id: id)).exists?
  def in_circle?(circle) = memberships.exists?(circle:)
  def showcase = creatures.where(place: "walk").order(:walk_order)
end
