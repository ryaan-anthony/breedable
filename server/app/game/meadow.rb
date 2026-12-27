# Who is in a player's meadow. Until phones can sense each other, that is residents only (RES-001).
# The server picks who visits, so a resident is never in two meadows at once (RES-011).
class Meadow
  GUESTS = 6              # for a player
  HAUNTS = %w[cave lake snow].freeze # the places to explore, each with its regulars (ENC-039)
  LINGER = 3              # residents in each of a player's places
  SPARE = 12              # kept free for other players' meadows before anyone lingers elsewhere
  COMPANY = 2             # for a resident with nobody to visit (RES-005)
  STAY = 12..50           # minutes
  GOODBYE = 2.minutes     # they leave the screen a little before they are gone, so a wave sent just then still gets there
  BASE, EACH = 24, 8      # residents wanted: a few to start with, then more for every active player (RES-011)

  def self.wanted = BASE + EACH * Player.people.where(seen_at: 1.day.ago..).count
  # In the same meadow: one is visiting the other, or both are visiting someone.
  def self.together?(a, b)
    at = Visit.now.where(guest_id: [ a.id, b.id ]).pluck(:guest_id, :host_id).to_h
    at[a.id] == b.id || at[b.id] == a.id || (at[a.id].present? && at[a.id] == at[b.id])
  end

  def initialize(player) = @me = player

  def people
    host = Visit.now.find_by(guest_id: @me.id)&.host_id
    fill unless host
    ids = Visit.where(leaves_at: (@me.resident? ? 0.minutes : GOODBYE).from_now.., host_id: host || @me.id).pluck(:guest_id) + [ host ].compact - [ @me.id ] - @me.hidden_ids
    Player.where(id: ids).order(:id)
  end

  # Where each of my visitors is. A resident only ever sees one meadow.
  def spots = @me.resident? ? {} : Visit.where(host_id: @me.id).pluck(:guest_id, :place).to_h

  private

  ONE_AT_A_TIME = 7_310_011 # two meadows filling at once could each wait for the other's guests

  # Whoever is playing right now comes first, so a wave is often answered soon.
  def fill
    limits = @me.resident? ? { "meadow" => COMPANY } : { "meadow" => GUESTS, **HAUNTS.to_h { |h| [ h, LINGER ] } }
    here = Visit.now.where(host_id: @me.id).group(:place).count
    return if @me.last_wild_on.nil? || @me.guide_id || limits.all? { |place, limit| here[place].to_i >= limit } # Pip teaches first (ONB-011)
    ApplicationRecord.transaction do
      @me.lock!
      ApplicationRecord.connection.execute("select pg_advisory_xact_lock(#{ONE_AT_A_TIME})")
      Visit.where(leaves_at: ..Time.current).delete_all
      next if Visit.exists?(guest_id: @me.id)
      here = Visit.where(host_id: @me.id).group(:place).count
      limits.each do |place, limit|
        room = limit - here[place].to_i
        room = [ room, free.count - SPARE ].min if HAUNTS.include?(place)
        free.order(Arel.sql(first_in(place))).limit(room).lock("FOR UPDATE SKIP LOCKED").pluck(:id).each { |id| welcome(id, place) } if room > 0
      end
    end
  end

  # Whoever is playing now goes to the meadow first. A place to explore has regulars, so the same faces turn up there.
  def first_in(place)
    haunt = HAUNTS.index(place)
    haunt ? "(resident_number % #{HAUNTS.size} = #{haunt}) desc, random()" : "(seen_at > now() - interval '10 minutes') desc nulls last, random()"
  end

  # Residents who can come over. A player comes first: a resident only keeping another resident company is free to leave.
  def free
    busy = Visit.joins(:host)
    busy = busy.where(players: { resident_number: nil }) unless @me.resident?
    all = Player.residents.where(guide_id: nil).where.not(last_wild_on: nil).where.not(id: [ @me.id, *@me.hidden_ids ]).where.not(id: busy.select(:guest_id))
    @me.resident? ? all.where.not(id: Visit.select(:host_id)) : all
  end

  def welcome(id, place)
    Visit.where(guest_id: id).or(Visit.where(host_id: id)).delete_all
    Visit.create!(guest_id: id, host_id: @me.id, place:, leaves_at: rand(STAY).minutes.from_now)
  end
end
