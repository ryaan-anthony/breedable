#!/usr/bin/env ruby
# frozen_string_literal: true

# Validates Breedable name libraries (NAM-001–NAM-009, PRV-006).
# Usage: ruby scripts/validate_names.rb

require "yaml"
require "set"

ROOT = File.expand_path("..", __dir__)
NAMES = File.join(ROOT, "data", "names")

GENUS_COUNT = 50
SPECIES_PER_GENUS = 60
SPECIES_TOTAL = 3_000
MIN_USERNAME_WORDS = 1_500
MIN_COMBOS = 1_000_000

def load_list(path)
  File.readlines(path, chomp: true).map(&:strip).reject { |line| line.empty? || line.start_with?("#") }
end

def fail!(errors, message)
  errors << message
end

def pronounceable?(name)
  s = name.downcase
  return false unless s.match?(/\A[a-z]+\z/)
  return false unless s.match?(/[aeiouy]/)
  return false if s.match?(/(.)\1\1/)
  run = 0
  s.each_char do |ch|
    if "aeiouy".include?(ch)
      run = 0
    else
      run += 1
      return false if run >= 4
    end
  end
  true
end

def validate!
  errors = []

  genera = YAML.load_file(File.join(NAMES, "genera.yml"))
  species = YAML.load_file(File.join(NAMES, "species.yml"))
  adjectives = load_list(File.join(NAMES, "username_adjectives.txt"))
  nouns = load_list(File.join(NAMES, "username_nouns.txt"))
  blocklist = load_list(File.join(NAMES, "blocklist.txt")).map(&:downcase)
  reserved = load_list(File.join(NAMES, "reserved.txt")).map { |w| w.downcase.gsub(/[^a-z]/, "") }.to_set
  real_genera = load_list(File.join(NAMES, "real_genera.txt")).map(&:downcase).to_set
  bad_pairs = load_list(File.join(NAMES, "bad_pairs.txt")).map { |line| line.downcase.split(/\s+/, 2) }
  long_block_words = blocklist.select { |b| b.length >= 5 }
  word_block_re = long_block_words.empty? ? nil : Regexp.union(long_block_words)

  fail!(errors, "NAM-001: expected #{GENUS_COUNT} genera, got #{genera.size}") unless genera.size == GENUS_COUNT
  fail!(errors, "NAM-002: species.yml genus keys must match genera.yml") unless species.keys.sort == genera.keys.sort

  genus_names = genera.keys
  fail!(errors, "NAM-004: genus names must be unique") unless genus_names.uniq.size == genus_names.size

  genus_names.each do |name|
    fail!(errors, "NAM-004: genus #{name} must be 4-10 letters") unless name.match?(/\A[A-Z][a-z]{3,9}\z/)
    fail!(errors, "NAM-004: genus #{name} is a real animal genus") if real_genera.include?(name.downcase)
    fail!(errors, "NAM-004: genus #{name} collides with a reserved franchise name") if reserved.include?(name.downcase)
    fail!(errors, "NAM-004: genus #{name} is not pronounceable") unless pronounceable?(name)
    theme = genera[name].is_a?(Hash) ? genera[name]["theme"].to_s : ""
    fail!(errors, "NAM-006: genus #{name} needs a one-line theme") if theme.strip.empty? || theme.include?("\n")
  end

  all_species = []
  species.each do |genus, names|
    fail!(errors, "NAM-002: #{genus} must have #{SPECIES_PER_GENUS} species, got #{names.size}") unless names.size == SPECIES_PER_GENUS
    names.each do |sp|
      all_species << sp
      fail!(errors, "NAM-005: species #{sp} must be 4-14 letters") unless sp.match?(/\A[A-Z][a-z]{3,13}\z/)
      fail!(errors, "NAM-005: species #{sp} is not pronounceable") unless pronounceable?(sp)
      fail!(errors, "NAM-005: species #{sp} collides with a reserved franchise name") if reserved.include?(sp.downcase)
      genus_key = genus.downcase
      species_key = sp.downcase
      shared = (0..(genus_key.length - 3)).any? { |i| species_key.include?(genus_key[i, 3]) }
      fail!(errors, "NAM-005: species #{sp} is not related to genus #{genus}") unless shared || species_key.start_with?(genus_key[0, 2])
    end
  end

  fail!(errors, "NAM-002: expected #{SPECIES_TOTAL} species, got #{all_species.size}") unless all_species.size == SPECIES_TOTAL
  fail!(errors, "NAM-002: species names must be unique game-wide") unless all_species.map(&:downcase).uniq.size == all_species.size

  fail!(errors, "NAM-003: need at least #{MIN_USERNAME_WORDS} adjectives, got #{adjectives.size}") if adjectives.size < MIN_USERNAME_WORDS
  fail!(errors, "NAM-003: need at least #{MIN_USERNAME_WORDS} nouns, got #{nouns.size}") if nouns.size < MIN_USERNAME_WORDS
  combos = adjectives.size * nouns.size
  fail!(errors, "NAM-003: username combinations must be at least #{MIN_COMBOS}, got #{combos}") if combos < MIN_COMBOS

  [adjectives, nouns].each do |list|
    fail!(errors, "NAM-007: username words must be unique") unless list.uniq.size == list.size
    list.each do |word|
      fail!(errors, "NAM-007: username word #{word} must be lowercase a-z, 3-12 letters") unless word.match?(/\A[a-z]{3,12}\z/)
      fail!(errors, "NAM-007: username word #{word} looks like an age or year") if word.match?(/\A(19|20)\d{2}\z/)
      fail!(errors, "NAM-008: username word #{word} is blocklisted") if blocklist.include?(word)
      hit = word[word_block_re] if word_block_re
      fail!(errors, "NAM-008: username word #{word} contains blocklisted substring #{hit}") if hit
    end
  end

  # Individual words are already scanned. A new hit can only span the join.
  long_block = blocklist.select { |b| b.length >= 5 }
  adj_set_by_suffix = Hash.new { |h, k| h[k] = [] }
  noun_set_by_prefix = Hash.new { |h, k| h[k] = [] }
  adjectives.each do |adj|
    (1...adj.length).each { |n| adj_set_by_suffix[adj[-n, n]] << adj }
  end
  nouns.each do |noun|
    (1...noun.length).each { |n| noun_set_by_prefix[noun[0, n]] << noun }
  end
  long_block.each do |term|
    (1...term.length).each do |split|
      prefix = term[0, split]
      suffix = term[split, term.length - split]
      next if prefix.empty? || suffix.empty?
      adj_set_by_suffix[prefix].each do |adj|
        noun_set_by_prefix[suffix].each do |noun|
          fail!(errors, "NAM-008: concatenated username #{adj}#{noun} contains #{term}")
        end
      end
    end
  end

  adj_set = adjectives.to_set
  noun_set = nouns.to_set
  bad_pairs.each do |pair|
    fail!(errors, "NAM-008: bad pair must be 'adjective noun'") unless pair.size == 2
    next unless pair.size == 2
    if adj_set.include?(pair[0]) && noun_set.include?(pair[1])
      fail!(errors, "NAM-008: bad pair #{pair[0]}+#{pair[1]} is still generatable")
    end
  end

  unsafe = %w[
    baby infant juvenile young gay holy religious liberal wine beer vodka rum
    marihuana marijuana moonshine schnapps cognac popsicle velveeta placenta
    seductive sultry goofy champagne cider claret beaujolais chardonnay chianti
    riesling zinfandel vermouth daiquiri firewater intoxicant angelic blessed
    devout divine heavenly pious sacred saintly spiritual worshipped alluring
    chaste curvaceous curvy foxy saucy shapely childlike mature youthful elder
    locoweed hot desirous enticing luscious steamy juicy penetrating yearning
    moist strangler firebug gamecock salmonella escherichia streptococci cootie
    pansy
  ]
  (adjectives + nouns).each do |word|
    fail!(errors, "NAM-007/PRV-006: username word #{word} is not kid-safe") if unsafe.include?(word)
  end

  if errors.empty?
    puts "OK"
    puts "genera=#{genera.size}"
    puts "species=#{all_species.size}"
    puts "adjectives=#{adjectives.size}"
    puts "nouns=#{nouns.size}"
    puts "username_combos=#{combos}"
    puts "reserved=#{reserved.size}"
    puts "blocklist=#{blocklist.size}"
    puts "bad_pairs=#{bad_pairs.size}"
    0
  else
    errors.first(50).each { |e| warn e }
    warn "#{errors.size} error(s)" if errors.size > 50
    1
  end
end

exit validate! if $PROGRAM_NAME == __FILE__
