# Player and circle names. Players never type one (PRV-006, NAM-008, CIR-033).
module Names
  DIR = Rails.root.join("..", "data", "names")
  words = ->(f) { File.readlines(DIR.join(f), chomp: true).map(&:strip).reject { |l| l.empty? || l.start_with?("#") } }
  ADJECTIVES = words["username_adjectives.txt"].freeze
  NOUNS = words["username_nouns.txt"].freeze
  BAD_PAIRS = words["bad_pairs.txt"].to_set.freeze
  BAD_TERMS = (words["blocklist.txt"] + words["joined_terms.txt"]).map(&:downcase).uniq.freeze
  CIRCLE_FIRST = %w[Moonlit Golden Starlit Dancing Velvet Merry Glowing Whispering Sunny Misty Humming Silver Drifting Cozy Twinkling Rosy].freeze
  CIRCLE_LAST = %w[Cove Glade Hollow Grove Lagoon Hilltop Garden Bay Meadow Brook Harbor Clearing Terrace Island Valley Orchard].freeze

  module_function

  def ok?(adjective, noun)
    joined = "#{adjective}#{noun}".downcase
    !BAD_PAIRS.include?("#{adjective} #{noun}") && BAD_TERMS.none? { |t| joined.include?(t) }
  end

  def player
    50.times do
      a, n = ADJECTIVES.sample(random: SecureRandom), NOUNS.sample(random: SecureRandom)
      name = "#{a.capitalize}#{n.capitalize}"
      return name if ok?(a, n) && !Player.exists?(name:)
    end
    raise "No free name found"
  end

  def circles(count = 3) = Array.new(count * 4) { "#{CIRCLE_FIRST.sample} #{CIRCLE_LAST.sample}" }.uniq.first(count)
end
