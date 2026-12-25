# The computer guide's creature, while a new player is still learning (ONB-010).
class AddGuideToPlayers < ActiveRecord::Migration[8.1]
  def change = add_reference(:players, :guide, type: :uuid, foreign_key: { to_table: :creatures })
end
