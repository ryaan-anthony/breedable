class CreateGame < ActiveRecord::Migration[8.1]
  def change
    create_table :players, id: :uuid do |t|
      t.string :key_digest, null: false, index: { unique: true }
      t.string :name, null: false, index: { unique: true }
      t.boolean :first_friend_paid, null: false, default: false
      t.date :last_wild_on
      t.datetime :seen_at
      t.timestamps
    end
    create_table :circles, id: :uuid do |t|
      t.string :name, null: false
      t.timestamps
    end
    create_table :creatures, id: :uuid do |t|
      t.references :owner, type: :uuid, index: false, foreign_key: { to_table: :players }
      t.string :genus, null: false
      t.string :species, null: false
      t.jsonb :slots, null: false
      t.jsonb :mutated, null: false, default: []
      t.bigint :seed, null: false
      t.integer :version, null: false
      t.boolean :novel, null: false, default: false
      t.boolean :heirloom, null: false, default: false
      t.references :parent_a, type: :uuid, foreign_key: { to_table: :creatures }
      t.references :parent_b, type: :uuid, foreign_key: { to_table: :creatures }
      t.uuid :litter                                # eggs that count as siblings without parents (ONB-004)
      t.integer :generation, null: false, default: 0
      t.integer :descendants, null: false, default: 0
      t.boolean :counted, null: false, default: false
      t.integer :breeds, null: false, default: 0
      t.datetime :ready_at
      t.datetime :hatches_at, null: false
      t.datetime :gifted_at
      t.datetime :released_at
      t.string :place, null: false, default: "home" # wild, home, walk, circle
      t.integer :walk_order
      t.references :circle, type: :uuid, foreign_key: true
      t.boolean :listed, null: false, default: false
      t.timestamps
      t.index [ :owner_id, :place ]
      t.check_constraint "place in ('wild','home','walk','circle')", name: "creature_place"
      t.check_constraint "(place = 'circle') = (circle_id is not null)", name: "creature_circle"
      t.check_constraint "not listed or place = 'circle'", name: "creature_listed"
    end
    %i[friendships pair_waits].each do |name|
      create_table name, id: :uuid do |t|
        t.references :low, type: :uuid, null: false, index: false, foreign_key: { to_table: :players }
        t.references :high, type: :uuid, null: false, foreign_key: { to_table: :players }
        (t.integer :step, null: false, default: 0; t.datetime :last_at, null: false) if name == :pair_waits
        t.timestamps
        t.index [ :low_id, :high_id ], unique: true
        t.check_constraint "low_id < high_id", name: "#{name}_order"
      end
    end
    create_table :blocks, id: :uuid do |t|
      t.references :player, type: :uuid, null: false, index: false, foreign_key: true
      t.references :blocked, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.timestamps
      t.index [ :player_id, :blocked_id ], unique: true
    end
    create_table :memberships, id: :uuid do |t|
      t.references :circle, type: :uuid, null: false, index: false, foreign_key: true
      t.references :player, type: :uuid, null: false, foreign_key: true
      t.references :invited_by, type: :uuid, foreign_key: { to_table: :players }
      t.timestamps
      t.index [ :circle_id, :player_id ], unique: true
    end
    create_table :invites, id: :uuid do |t|
      t.references :circle, type: :uuid, null: false, index: false, foreign_key: true
      t.references :from, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.references :to, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.timestamps
      t.index [ :circle_id, :to_id ], unique: true
    end
    create_table :requests, id: :uuid do |t|
      t.string :kind, null: false                   # trade, breed
      t.string :status, null: false, default: "open"
      t.references :circle, type: :uuid, null: false, foreign_key: true
      t.references :from, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.references :to, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.references :offered, type: :uuid, null: false, index: false, foreign_key: { to_table: :creatures }
      t.references :wanted, type: :uuid, null: false, foreign_key: { to_table: :creatures }
      t.datetime :expires_at, null: false
      t.timestamps
      t.index :offered_id, unique: true, where: "status = 'open'", name: "one_open_request_per_creature"
    end
    create_table :events, id: :uuid do |t|
      t.references :circle, type: :uuid, null: false, index: false, foreign_key: true
      t.references :player, type: :uuid, foreign_key: { on_delete: :nullify }
      t.string :kind, null: false                   # joined, traded, bred, gifted
      t.string :species
      t.datetime :created_at, null: false
      t.index [ :circle_id, :created_at ]
    end
  end
end
