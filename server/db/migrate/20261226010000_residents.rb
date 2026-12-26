class Residents < ActiveRecord::Migration[8.1]
  def change
    add_column :players, :resident, :boolean, null: false, default: false   # played by the game (RES-001)
    add_index :players, :resident, where: "resident"
    add_index :players, :seen_at
    create_table :visits, id: :uuid do |t|                                  # a resident in someone's meadow
      t.references :guest, type: :uuid, null: false, foreign_key: { to_table: :players }, index: { unique: true }   # never in two at once (RES-011)
      t.references :host, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.datetime :leaves_at, null: false
      t.check_constraint "guest_id <> host_id", name: "visits_not_self"
    end
    create_table :waves, id: :uuid do |t|                                   # ENC-003
      t.references :from, type: :uuid, null: false, foreign_key: { to_table: :players }, index: false
      t.references :to, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.datetime :sent_at, null: false
      t.index %i[from_id to_id], unique: true
    end
  end
end
