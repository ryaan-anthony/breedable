require "test_helper"

class GeneticsTest < ActiveSupport::TestCase
  SAME = JSON.parse(File.read(Rails.root.join("test/fixtures/genetics.json")))

  test "matches the app's engine roll for roll (GEN-012)" do
    assert_equal SAME["slots"], Genetics::SLOTS
    assert_equal SAME["heirlooms"].map { |h| [ h["slot"], h["name"] ] }, Genetics::HEIRLOOMS
    SAME["wild"].each { |w| assert_equal w["slots"], Genetics.wild(w["seed"]) }
    SAME["breeds"].each do |b|
      c = Genetics.breed(b["a"], b["b"], "Quizzle", "Glimpy", b["seed"], novel: b["novel"])
      assert_equal [ b["slots"], b["species"], b["mutated"] ], [ c[:slots], c[:species], c[:mutated] ]
      assert_equal [ b["shown"], b["rarity"] ], [ Genetics::KEYS.to_h { |k| [ k, Genetics.shown(c[:slots], k) ] }, Genetics.rarity(c[:slots]) ]
    end
  end

  test "first eggs and rerolls match the app's engine (GEN-019, GEN-020)" do
    pick = ->(n) { r = Genetics.rng(n); -> { (r.call * 4294967296).floor } }
    SAME["varied"].each { |v| assert_equal v["slots"], Genetics.varied(v["seed"]) }
    SAME["guides"].each { |g| assert_equal [ g["species"], g["seed"] ], Genetics.guide(g["slots"], "Quizzle", %w[Glimpy Lookalo Fivesy], pick: pick.(g["pick"])) }
    SAME["fresh"].each { |f| assert_equal f["seed"], Genetics.fresh(f["a"], f["b"], "Quizzle", f["other"], novel: f["novel"], once: f["once"], pick: pick.(f["pick"])) }
  end

  test "inheritance and mutation keep to their rates (GEN-004, GEN-006, BRD-011, GEN-017)" do
    a, b = %w[Plain Stars].map { |p| Genetics::KEYS.to_h { |k| [ k, [ Genetics::SLOTS[k]["alleles"][0][0], Genetics::SLOTS[k]["alleles"][1][0] ] ] }.merge("pattern" => [ p, "Spots" ]) }
    r = Random.new(5)
    { false => 0.025, true => 0.0375 }.each do |novel, rate|
      n = 12_000
      spots = changed = 0
      n.times { c = Genetics.breed(a, b, "x", "y", r.rand(2**32), novel:); spots += 1 if c[:slots]["pattern"][0] == "Spots"; changed += c[:mutated].size }
      assert_in_delta 0.5, spots / n.to_f, 0.02
      same_gene = 0.23 # a mutation can land on the gene that was already there
      assert_operator changed / (n * 8.0), :<, rate
      assert_operator changed / (n * 8.0), :>, rate * (1 - same_gene) * 0.85
    end
    assert_empty Array.new(500) { Genetics.wild(r.rand(2**32)) }.reject { |s| Genetics.rarity(s) <= 1 }
  end

  test "names are safe and unique (PRV-006, NAM-008)" do
    assert_not Names.ok?("pretty", "boy")
    100.times { assert_match(/\A[A-Z][a-z]+[A-Z][a-z]+\z/, Names.player) }
  end
end
