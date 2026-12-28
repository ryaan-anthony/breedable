# The gene rules, matching prototype/genetics.js roll for roll (GEN-004 to GEN-012).
# test/game/genetics_test.rb checks both engines against the same results.
module Genetics
  VERSION = 1
  VARIED = 2                                    # marks first eggs, which roll differently (GEN-019)
  SLOTS = JSON.parse(File.read(Rails.root.join("config/genes.json"))).freeze
  KEYS = SLOTS.keys.freeze
  SPECIES = {
    "Bobbin" => %w[Snozzle Mooshi Moombo Dorbit Gubbly Pomplet Tibbit Wumby],
    "Peeper" => %w[Quizzle Glimpy Lookalo Fivesy Ogglet Triptik Squintle],
    "Earhand" => %w[Flibbit Earlo Zuzzle Flopsom],
    "Wobbler" => %w[Bumbo Jiggit Tottle Rockabo Doddle Hobnob],
    "Loafer" => %w[Squonkle Plomp Lollop Mellozo Drowzle Lazlump Cushby],
    "Drifter" => %w[Aerobo Bobadrift Zephlo Nimbo Ooloo],
    "Topknot" => %w[Fringle Coiffo Zazzy Twizzet Plumadoo Sproingo Frazzle Tasselin Crownlet Whiffy],
    "Grinner" => %w[Chompadoo Gnashley Smirkle Beamo Toofus Gigglesnap Grumbo Teeheelo Blabbit],
    "Oddlet" => %w[Quorb Zibzab Wonkle Jumbix Oddsworth Glonk],
    "Bigtail" => %w[Swooshi Trailo Curlywig Dragonfluff Taffeta Swishkin Tombolo Whirly Flickabee]
  }.freeze                                      # all 71 (CAST-002), the same as in prototype/art.js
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

  # A first egg gives every Common and Uncommon look the same chance to show (GEN-019).
  def varied(seed)
    r = rng(seed)
    KEYS.to_h do |k|
      list = SLOTS[k]["alleles"].select { |_, t| WILD_WEIGHT[t] > 0 }
      see = k == "aura" ? roll(k, WILD_WEIGHT, r) : list[(r.call * list.size).floor][0]
      other = roll(k, WILD_WEIGHT, r)
      [ k, [ see, rank(k, other) < rank(k, see) ? see : other ] ]
    end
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

  # What anyone notices first: shape, body color, pattern, crest and tail.
  def looks(slots, species)
    pattern = shown(slots, "pattern")[0]
    [ species, shown(slots, "color")[0], pattern == "Plain" ? pattern : pattern + shown(slots, "ink")[0], shown(slots, "crest")[0], shown(slots, "tail")[0] ]
  end

  # Two creatures pass for copies when they share a shape and body color, or nearly everything else.
  def alike?(a, b, strict = false)
    n = a.zip(b).count { |x, y| x != y }
    n < 2 || (a[0] == b[0] && a[1] == b[1] && (strict || n < 3))
  end

  # The guide's creature: one that shares none of those looks with the player's. Returns its species and seed.
  def guide(slots, species, others, pick: method(:seed))
    mine = looks(slots, species)
    81.times do |i|
      kind = others[(pick.call / 4294967296.0 * others.size).floor]
      s = pick.call
      return [ kind, s ] if i == 80 || looks(varied(s), kind).zip(mine).none? { |x, y| x == y }
    end
  end

  # Picks the seed for an egg. If the offspring passes for a copy of a parent, roll again, a few times at most (GEN-020).
  # A second roll can't bring a mutation or change which Rare or better genes it shows or carries, and parents who look alike get their first roll, so this can't be used to fish for rare genes.
  # once: the egg with the guide, one per player. It is held to more, with more tries, and never has its parent's shape and body color together.
  def fresh(first, second, first_species, second_species, novel: false, once: false, pick: method(:seed))
    a, b = looks(first, first_species), looks(second, second_species)
    kept = s = pick.call
    child = breed(first, second, first_species, second_species, s, novel:)
    rare = ->(slots) { KEYS.map { |k| [ slots[k], shown(slots, k) ].map { |l| l.select { |n| tier(k, n) > 1 }.sort } } << (shown(slots, "pattern") == [ "Plain" ]) }
    first_rares = rare.(child[:slots])
    return kept if !once && (child[:mutated].any? || alike?(a, b))
    (once ? 401 : 13).times do
      c = looks(child[:slots], child[:species])
      return s if (once || (child[:mutated].empty? && rare.(child[:slots]) == first_rares)) && !alike?(c, a, once) && !alike?(c, b, once)
      s = pick.call
      child = breed(first, second, first_species, second_species, s, novel:)
    end
    kept
  end

  # What anyone can see: one allele, or two when both colors show (GEN-005).
  def shown(slots, slot)
    hi, lo = slots[slot].sort_by { |n| rank(slot, n) }
    SLOTS[slot]["codominant"] && hi != lo ? [ hi, lo ] : [ hi ]
  end

  def hides?(slots, slot) = shown(slots, slot).size == 1 && slots[slot].uniq.size == 2
  def rarity(slots) = KEYS.reject { |k| k == "ink" && shown(slots, "pattern") == [ "Plain" ] }.flat_map { |k| shown(slots, k).map { |n| tier(k, n) } }.max
end
