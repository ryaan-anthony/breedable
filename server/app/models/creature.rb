class Creature < ApplicationRecord
  WALKERS = 3 # the showcase (ENC-006)
  belongs_to :owner, class_name: "Player", optional: true
  belongs_to :parent_a, class_name: "Creature", optional: true
  belongs_to :parent_b, class_name: "Creature", optional: true

  # Out and about, so it can match, swap or come along. One in a nest can't (BRD-016).
  scope :free, -> { where(place: %w[home walk], opened: true, hatches_at: ..Time.current) }
  def free? = place.in?(%w[home walk]) && opened && hatched?

  def hatched? = hatches_at <= Time.current
  def parent_ids = [ parent_a_id, parent_b_id ].compact
  def cooling? = ready_at.present? && ready_at > Time.current

  # Blocked within two generations: parent, grandparent, full or half sibling (BRD-004).
  def related?(other)
    up = ->(c) { c.parent_ids + Creature.where(id: c.parent_ids).pluck(:parent_a_id, :parent_b_id).flatten.compact }
    id == other.id || up[self].include?(other.id) || up[other].include?(id) || (parent_ids & other.parent_ids).any?
  end

  def bred_with?(other) = Creature.where(parent_a_id: id, parent_b_id: other.id).or(Creature.where(parent_a_id: other.id, parent_b_id: id)).exists?

  # Hidden genes are never sent, only that something is hidden (GEN-015).
  def as_seen
    { id:, genus:, species:, generation:, descendants:, heirloom:, glows:, place:, hatched: hatched?, hatches_at:, born_on: hatches_at.to_date, rarity: Genetics.rarity(slots),
      looks: Genetics::KEYS.to_h { |k| [ k, Genetics.shown(slots, k) ] }, hides: Genetics::KEYS.select { |k| Genetics.hides?(slots, k) } }
      .then { |h| hatched? ? h : h.slice(:id, :genus, :place, :hatched, :hatches_at, :heirloom, :glows).merge(looks: h[:looks].slice("color")) } # CRE-007
  end

  def as_mine = as_seen.merge(opened:, ready_at: cooling? ? ready_at : nil, giftable_at: gifted_at && gifted_at + 7.days, walk_order:, dipped:, **(place == "nest" && !opened ? { parents: [ parent_a, parent_b ].compact.map { |c| { mine: c.owner_id == owner_id, **c.as_seen.except(:place) } } } : {}))
end
