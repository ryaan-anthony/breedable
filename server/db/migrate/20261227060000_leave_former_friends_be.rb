# Who ended a friendship with a resident, so it keeps its distance (RES-018).
class LeaveFormerFriendsBe < ActiveRecord::Migration[8.1]
  def change
    create_table :partings, id: :uuid do |t|
      t.references :player, type: :uuid, null: false, foreign_key: true, index: false
      t.references :resident, type: :uuid, null: false, foreign_key: { to_table: :players }
      t.datetime :created_at, null: false
      t.index %i[player_id resident_id], unique: true
    end
  end
end
