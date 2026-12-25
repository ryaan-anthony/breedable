# The gene rules, matching prototype/genetics.js roll for roll (GEN-004 to GEN-012).
# test/game/genetics_test.rb checks both engines against the same results.
module Genetics
  VERSION = 1
  SLOTS = JSON.parse(File.read(Rails.root.join("config/genes.json"))).freeze
  KEYS = SLOTS.keys.freeze
  SPECIES = {
    "Bobbin" => %w[Snozzle Mooshi Mimbo Dorbit], "Peeper" => %w[Quizzle Glimpy Lookalo Fivesy], "Earhand" => %w[Flibbit Earlo Zuzzle Flopsom]
  }.freeze                                      # launch cast (CAST-002)
  MUTATION = 0.025                              # GEN-006
  NOVELTY = 1.5                                 # BRD-011
  MUTATION_WEIGHT = [ 50, 30, 14, 5, 1 ].freeze # GEN-007
  WILD_WEIGHT = [ 75, 25, 0, 0, 0 ].freeze      # GEN-017
  HEIRLOOMS = %w[pattern eyes crest tail aura].flat_map { |s| SLOTS[s]["alleles"].select { |_, t| [ 2, 3 ].include?(t) }.map { |n, _| [ s, n ] } }.freeze # GEN-016
  M = 0xFFFFFFFF

  module_function

  def seed = SecureRandom.random_number(M + 1)

  def rng(seed)
    a = seed & M
    lambda do
      a = (a + 0x6D2B79F5) & M
      t = ((a ^ (a >> 15)) * (a | 1)) & M
      t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & M)) & M
      ((t ^ (t >> 14)) & M) / 4294967296.0
    end
  end

  def rank(slot, name) = SLOTS[slot]["alleles"].index { |n, _| n == name }
  def tier(slot, name) = SLOTS[slot]["alleles"][rank(slot, name)][1]

  def roll(slot, weights, r)
    list = SLOTS[slot]["alleles"]
    tiers = list.map(&:last).uniq.select { |t| weights[t] > 0 }
    x = r.call * tiers.sum { |t| weights[t] }
    picked = tiers.last
    tiers.each { |t| x -= weights[t]; (picked = t; break) if x < 0 }
    pool = list.select { |_, t| t == picked }
    pool[(r.call * pool.size).floor][0]
  end

  def wild(seed)
    r = rng(seed)
    KEYS.to_h { |k| [ k, [ roll(k, WILD_WEIGHT, r), roll(k, WILD_WEIGHT, r) ] ] }
  end

  def breed(first, second, first_species, second_species, seed, novel: false)
    r = rng(seed)
    mutated = []
    chance = MUTATION * (novel ? NOVELTY : 1)
    slots = KEYS.to_h do |k|
      pair = [ first[k][r.call < 0.5 ? 0 : 1], second[k][r.call < 0.5 ? 0 : 1] ]
      if r.call < chance
        side = r.call < 0.5 ? 0 : 1
        gene = roll(k, MUTATION_WEIGHT, r)
        if gene != pair[side]
          pair[side] = gene
          mutated << { "slot" => k, "side" => side }
        end
      end
      [ k, pair ]
    end
    { slots:, mutated:, species: r.call < 0.5 ? first_species : second_species }
  end

  # What anyone can see: one allele, or two when both colors show (GEN-005).
  def shown(slots, slot)
    hi, lo = slots[slot].sort_by { |n| rank(slot, n) }
    SLOTS[slot]["codominant"] && hi != lo ? [ hi, lo ] : [ hi ]
  end

  def hides?(slots, slot) = shown(slots, slot).size == 1 && slots[slot].uniq.size == 2
  def rarity(slots) = KEYS.reject { |k| k == "ink" && shown(slots, "pattern") == [ "Plain" ] }.flat_map { |k| shown(slots, k).map { |n| tier(k, n) } }.max
end
