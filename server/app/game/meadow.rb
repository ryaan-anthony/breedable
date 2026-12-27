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

  # And as many again as any one player has already met and won't be visited by: friends, former friends and blocked ones. So there is always someone new.
  def self.wanted
    today = 1.day.ago
    met = ApplicationRecord.connection.select_value(ActiveRecord::Base.sanitize_sql([ <<~SQL, Parting::DISTANCE.ago, today ]))
      select count(*) n from (
        select low_id me, high_id other from friendships union select high_id, low_id from friendships
        union select player_id, blocked_id from blocks union select player_id, resident_id from partings where created_at > ?) met
      join players r on r.id = other and r.resident_number is not null
      join players p on p.id = me and p.resident_number is null and p.seen_at >= ?
      group by me order by n desc limit 1
    SQL
    BASE + EACH * Player.people.where(seen_at: today..).count + met.to_i
  end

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
    here = strangers(Visit.now)
    short = limits.select { |place, limit| here[place].to_i < limit }.keys
    return if @me.last_wild_on.nil? || @me.guide_id || short.empty? # Pip teaches first (ONB-011)
    return if (short & HAUNTS) == short && free("cave").count <= SPARE
    ApplicationRecord.transaction do
      @me.lock!
      ApplicationRecord.connection.execute("select pg_advisory_xact_lock(#{ONE_AT_A_TIME})")
      Visit.where(leaves_at: ..Time.current).delete_all
      next if Visit.exists?(guest_id: @me.id)
      here = strangers(Visit)
      limits.each do |place, limit|
        room = limit - here[place].to_i
        room = [ room, free(place).count - SPARE ].min if HAUNTS.include?(place)
        free(place).order(Arel.sql(first_in(place))).limit(room).lock("FOR UPDATE SKIP LOCKED").pluck(:id).each { |id| welcome(id, place) } if room > 0
      end
    end
  end

  # Someone who just became a friend stays, but no longer takes up a visitor's place, so another new face comes along.
  def strangers(visits) = visits.where(host_id: @me.id).where.not(guest_id: @me.friend_ids).group(:place).count

  # A meadow takes whoever is playing now, and only then someone lingering in another player's cave. A place to explore has regulars: the same faces for the same player.
  def first_in(place)
    haunt = HAUNTS.index(place)
    return ActiveRecord::Base.sanitize_sql([ "(resident_number % ? = ?) desc, md5(players.id::text || ?)", HAUNTS.size, haunt, @me.id ]) if haunt
    ActiveRecord::Base.sanitize_sql([ "exists (select 1 from visits v where v.guest_id = players.id and v.place <> 'meadow'), (seen_at > ?) desc nulls last, random()", 10.minutes.ago ])
  end

  # Residents who can come over, never friends, who are around anyway (ENC-031). A player comes first: a resident only keeping another resident company is free to leave, and so is one lingering in a place when a meadow is short (RES-011).
  def free(place)
    # Whoever became the host's friend during the visit is free too: a friend is around anyway.
    busy = Visit.joins(:host).where("not exists (select 1 from friendships f where f.low_id = least(guest_id, host_id) and f.high_id = greatest(guest_id, host_id))")
    busy = busy.where(players: { resident_number: nil }) unless @me.resident?
    busy = busy.where(place: "meadow").or(busy.where(host_id: @me.id)) if place == "meadow" && !@me.resident?
    all = Player.residents.where(guide_id: nil).where.not(last_wild_on: nil).where.not(id: [ @me.id, *@me.hidden_ids, *@me.friend_ids ]).where.not(id: Parting.recent.where(player_id: @me.id).select(:resident_id)).where.not(id: busy.select(:guest_id))
    @me.resident? ? all.where.not(id: Visit.select(:host_id)) : all
  end

  def welcome(id, place)
    Visit.where(guest_id: id).or(Visit.where(host_id: id)).delete_all
    Visit.create!(guest_id: id, host_id: @me.id, place:, leaves_at: rand(STAY).minutes.from_now)
  end
end
