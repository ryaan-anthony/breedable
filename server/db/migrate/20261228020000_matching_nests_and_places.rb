# People you've waved with, picks, nests, active play and the grove (BRD-014 to BRD-016, ENC-043, ONB-012, CIR-040).
class MatchingNestsAndPlaces < ActiveRecord::Migration[8.1]
  def up
    create_table :meetings, id: :uuid do |t|
      t.uuid :low_id, null: false
      t.uuid :high_id, null: false
      t.datetime :created_at, null: false
      t.index %i[low_id high_id], unique: true
      t.index :high_id
      t.check_constraint "low_id < high_id", name: "meetings_order"
    end
    create_table :picks, id: :uuid do |t|
      t.uuid :from_id, null: false
      t.uuid :to_id, null: false
      t.boolean :yes, null: false
      t.datetime :created_at, null: false
      t.index %i[from_id to_id], unique: true
      t.index %i[to_id yes]
      t.index :created_at
    end
    change_table :players do |t|
      t.integer :played, default: 0, null: false
      t.integer :ask_after, default: 0, null: false
      t.datetime :beat_at
      t.string :places, array: true, default: [], null: false
      t.datetime :dipped_at
      t.boolean :glowed, default: false, null: false
    end
    change_table :creatures do |t|
      t.boolean :dipped, default: false, null: false
      t.boolean :glows, default: false, null: false
    end

    execute "insert into meetings (low_id, high_id, created_at) select low_id, high_id, created_at from friendships"
    # Circles are a secret place of real friends now, with nobody living there. Everyone's creatures go home (CIR-040).
    execute "update requests set status = 'revoked' where status = 'open' and (kind = 'breed' or circle_id is not null)"
    execute "update requests set circle_id = null"
    execute "update creatures set place = 'home', circle_id = null, listed = false where place = 'circle'"
    # Nothing uses these two any more, but the server being replaced still does for a moment. The next migration can drop them.
    %i[events pair_waits].each { |t| foreign_keys(t).each { |k| remove_foreign_key t, name: k.name } }
    execute "delete from pair_waits"
    %w[events invites memberships circles].each { |t| execute "delete from #{t}" }
    remove_check_constraint :creatures, name: "creature_place"
    add_check_constraint :creatures, "place in ('home', 'walk', 'circle', 'nest', 'wild')", name: "creature_place"
    # Eggs on their way wait in a nest inside (COL-016).
    execute "update creatures set place = 'nest', walk_order = null where not opened and generation > 0 and owner_id is not null and place = 'home'"
  end

  def down
    execute "update creatures set place = 'home' where place = 'nest'"
    remove_check_constraint :creatures, name: "creature_place"
    add_check_constraint :creatures, "place in ('wild', 'home', 'walk', 'circle')", name: "creature_place"
    remove_column :creatures, :dipped
    remove_column :creatures, :glows
    %i[glowed played ask_after beat_at places dipped_at].each { |c| remove_column :players, c }
    drop_table :picks
    drop_table :meetings
  end
end
