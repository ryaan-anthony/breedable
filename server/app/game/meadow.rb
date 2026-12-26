# Who is in a player's meadow. Until phones can sense each other, that is residents only (RES-001).
# The server picks who visits, so a resident is never in two meadows at once (RES-011).
class Meadow
  GUESTS = 6              # for a player
  COMPANY = 2             # for a resident with nobody to visit (RES-005)
  STAY = 12..50           # minutes
  BASE, EACH = 24, 8      # residents wanted: a few to start with, then more for every active player (RES-011)

  def self.wanted = BASE + EACH * Player.where(resident: false, seen_at: 1.day.ago..).count
  def self.here = Player.where(resident: true).count
  # In the same meadow: one is visiting the other, or both are visiting someone.
  def self.together?(a, b)
    at = Visit.now.where(guest_id: [ a.id, b.id ]).pluck(:guest_id, :host_id).to_h
    at[a.id] == b.id || at[b.id] == a.id || (at[a.id].present? && at[a.id] == at[b.id])
  end

  def initialize(player) = @me = player

  def people
    host = Visit.now.find_by(guest_id: @me.id)&.host_id
    fill unless host
    ids = Visit.now.where(host_id: host || @me.id).pluck(:guest_id) + [ host ].compact - [ @me.id ] - @me.hidden_ids
    Player.where(id: ids).order(:id)
  end

  private

  # Whoever is playing right now comes first, so a wave is often answered soon.
  def fill
    Visit.where(leaves_at: ..Time.current).delete_all
    return if @me.last_wild_on.nil?
    ApplicationRecord.transaction do
      @me.lock!
      next if Visit.exists?(guest_id: @me.id)
      room = (@me.resident ? COMPANY : GUESTS) - Visit.where(host_id: @me.id).count
      free.order(Arel.sql("(seen_at > now() - interval '10 minutes') desc nulls last, random()")).limit(room).lock("FOR UPDATE SKIP LOCKED").pluck(:id).each { |id| welcome(id) } if room > 0
    end
  end

  # Residents who can come over. A player comes first: a resident only keeping another resident company is free to leave.
  def free
    busy = Visit.joins(:host)
    busy = busy.where(players: { resident: false }) unless @me.resident
    all = Player.where(resident: true, guide_id: nil).where.not(last_wild_on: nil).where.not(id: [ @me.id, *@me.hidden_ids ]).where.not(id: busy.select(:guest_id))
    @me.resident ? all.where.not(id: Visit.select(:host_id)) : all
  end

  def welcome(id)
    Visit.where(guest_id: id).or(Visit.where(host_id: id)).delete_all
    Visit.create!(guest_id: id, host_id: @me.id, leaves_at: rand(STAY).minutes.from_now)
  end
end
