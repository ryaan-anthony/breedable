# Adds new offspring to every ancestor's count, in the background (COL-008, TEC-018).
# Each egg is counted once, even if the job runs again.
class CountDescendantsJob < ApplicationJob
  retry_on ActiveRecord::Deadlocked, wait: :polynomially_longer, attempts: 8

  def perform(egg_ids)
    egg_ids.each do |id|
      ApplicationRecord.transaction do
        egg = Creature.lock.find_by(id:, counted: false) or next
        ancestors = ApplicationRecord.connection.exec_query(<<~SQL, "Ancestors", [ egg.parent_a_id, egg.parent_b_id ]).rows.flatten
          with recursive up(id) as (
            select id from creatures where id in ($1, $2)
            union
            select p.id from up join creatures c on c.id = up.id join creatures p on p.id in (c.parent_a_id, c.parent_b_id)
          ) select id from up
        SQL
        Creature.where(id: ancestors).order(:id).lock.pluck(:id)
        Creature.where(id: ancestors).update_all("descendants = descendants + 1")
        egg.update_column(:counted, true)
      end
    end
  end
end
