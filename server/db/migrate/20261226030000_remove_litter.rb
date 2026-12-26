# First-friend eggs no longer come in pairs (ONB-004).
class RemoveLitter < ActiveRecord::Migration[8.1]
  def change = remove_column(:creatures, :litter, :uuid)
end
