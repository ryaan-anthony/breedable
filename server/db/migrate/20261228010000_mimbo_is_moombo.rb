# The species got a new name (CAST-002). It stays the same creature.
class MimboIsMoombo < ActiveRecord::Migration[8.1]
  def up = rename("Mimbo", "Moombo")
  def down = rename("Moombo", "Mimbo")

  private

  def rename(from, to) = %w[creatures events].each { |table| execute "update #{table} set species = '#{to}' where species = '#{from}'" }
end
