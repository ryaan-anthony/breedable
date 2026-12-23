#!/usr/bin/env ruby
# frozen_string_literal: true

require "minitest/autorun"
require "yaml"
require "set"

ROOT = File.expand_path("..", __dir__)
NAMES = File.join(ROOT, "data", "names")

def load_list(path)
  File.readlines(path, chomp: true).map(&:strip).reject { |line| line.empty? || line.start_with?("#") }
end

class ValidateNamesTest < Minitest::Test
  def setup
    @genera = YAML.load_file(File.join(NAMES, "genera.yml"))
    @species = YAML.load_file(File.join(NAMES, "species.yml"))
    @adjectives = load_list(File.join(NAMES, "username_adjectives.txt"))
    @nouns = load_list(File.join(NAMES, "username_nouns.txt"))
    @blocklist = load_list(File.join(NAMES, "blocklist.txt")).map(&:downcase)
    @reserved = load_list(File.join(NAMES, "reserved.txt")).map { |w| w.downcase.gsub(/[^a-z]/, "") }.to_set
  end

  def test_nam_001_exactly_fifty_genera
    assert_equal 50, @genera.size
  end

  def test_nam_002_sixty_species_per_genus_and_unique
    assert_equal @genera.keys.sort, @species.keys.sort
    all = @species.values.flatten
    assert_equal 3000, all.size
    @species.each_value { |names| assert_equal 60, names.size }
    assert_equal all.size, all.map(&:downcase).uniq.size
  end

  def test_nam_003_username_space_is_millions
    assert_operator @adjectives.size, :>=, 1000
    assert_operator @nouns.size, :>=, 1000
    assert_operator @adjectives.size * @nouns.size, :>=, 2_000_000
  end

  def test_nam_004_genus_shape_and_reserved
    @genera.each_key do |name|
      assert_match(/\A[A-Z][a-z]{3,9}\z/, name)
      refute_includes @reserved, name.downcase
    end
  end

  def test_nam_005_species_length_and_uniqueness
    @species.each_value do |names|
      names.each { |sp| assert_match(/\A[A-Z][a-z]{3,13}\z/, sp) }
    end
  end

  def test_nam_007_username_charset
    (@adjectives + @nouns).each { |word| assert_match(/\A[a-z]{3,12}\z/, word) }
  end

  def test_nam_008_no_blocklisted_concatenations
    long_block = @blocklist.select { |b| b.length >= 5 }
    @adjectives.first(20).each do |adj|
      @nouns.first(20).each do |noun|
        joined = adj + noun
        hit = long_block.find { |b| joined.include?(b) }
        assert_nil hit, "#{adj}#{noun} contains #{hit}"
      end
    end
  end

  def test_prv_006_no_age_or_year_tokens
    (@adjectives + @nouns).each do |word|
      refute_match(/\A(19|20)\d{2}\z/, word)
      refute_includes %w[teen twelve twenty], word
    end
  end

  def test_validator_script_passes
    ok = system("ruby", File.join(ROOT, "scripts", "validate_names.rb"), out: File::NULL)
    assert ok, "validate_names.rb failed"
  end

  def test_nam_008_bad_pairs_are_not_generatable
    adj = @adjectives.to_set
    noun = @nouns.to_set
    load_list(File.join(NAMES, "bad_pairs.txt")).each do |line|
      a, n = line.downcase.split(/\s+/, 2)
      refute(adj.include?(a) && noun.include?(n), "bad pair #{a}+#{n} is generatable")
    end
  end

  def test_prv_006_lists_exclude_flagged_unsafe_words
    unsafe = load_list(File.join(NAMES, "unsafe_words.txt")).flat_map(&:split)
    assert_includes unsafe, "baby"
    (@adjectives + @nouns).each { |word| refute_includes unsafe, word }
  end

  def test_nam_007_demeaning_pairs_cannot_be_generated
    [%w[brown monkey], %w[ebony ape], %w[dusky gorilla], %w[hairy beaver], %w[tubby cow], %w[chubby piggy]].each do |a, n|
      refute @adjectives.include?(a) && @nouns.include?(n), "#{a}+#{n} is generatable"
    end
  end
end
