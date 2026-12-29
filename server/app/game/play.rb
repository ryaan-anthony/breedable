# Everything a player can do. Each move checks the rules, then happens completely or not at all.
class Play
  CODE_LIFE = 30.seconds       # ENC-008
  REQUEST_LIFE = 24.hours      # TRD-006
  INCUBATION = 5.minutes       # BRD-007
  GIFT_WAIT = 7.days           # TRD-004
  OUTINGS = { "lake" => 30..40, "snow" => 180..240, "cave" => 480..720 }.freeze # minutes of play before someone asks you along, each player's own (ONB-012)
  BEAT = 60.seconds            # longest gap between two signs of play that still counts as playing
  DIP_WAIT = 20.hours          # CIR-042
  GLOWS = 0.25

  def initialize(player) = @me = player

  # The three eggs a new player picks from. Worked out from the player and a server secret, so the egg you pick is the one that hatches, and asking again never gives a better one.
  def first_eggs = first_families.map { |genus| Creature.new(genus:, **first_egg(genus).slice(:species, :slots), hatches_at: 1.minute.from_now) }

  # The first egg holds an heirloom. One of the residents in the new player's meadow is ready to wave once they come near, so a first friend is only a wave away (ONB-001, ONB-010, GEN-016).
  def start(genus)
    refuse(:unknown_genus) unless first_families.include?(genus)
    picked = first_egg(genus)
    first = tx do
      @me.lock!
      refuse(:already_started) if @me.last_wild_on
      @me.update!(last_wild_on: Date.current)
      egg(genus:, species: picked[:species], seed: picked[:seed], varied: true, place: "walk", walk_order: 0, heirloom: true) { picked[:slots] }
    end
    welcome(genus) unless @me.resident?
    [ first ]
  end

  # Someone with a free, rested creature of the same genus if there is one, so the two can match right away.
  def welcome(genus)
    here = Meadow.new(@me).people.ids
    ready = Creature.free.where(ready_at: [ nil, ..Time.current ])
    who = Player.residents.where(id: here).sort_by { |p| [ p.creatures.free.count > 1 ? 0 : 1, p.creatures.merge(ready).exists?(genus:) ? 0 : 1, -p.seen_at.to_f ] }.first or return
    Wave.upsert({ from_id: who.id, to_id: @me.id, sent_at: Time.current }, unique_by: %i[from_id to_id])
  end

  # The player watched it hatch. Its parent is free again, and both go out into the yard (COL-016).
  def open(id)
    tx do
      @me.lock!
      c = mine(id)
      refuse(:not_hatched) unless c.hatched?
      busy = @me.creatures.where(place: "nest", opened: false).where.not(id: c.id).pluck(:parent_a_id, :parent_b_id).flatten
      Creature.where(id: c.parent_ids - busy, owner: @me, place: "nest", opened: true).update_all(place: "home", updated_at: Time.current) if c.place == "nest"
      c.update!(opened: true, place: c.place == "nest" ? "home" : c.place)
      c
    end
  end

  # --- Friends, only in person (ENC-003, ENC-004) ---
  # Encrypted, so a code gives away nothing about who made it.
  # Made inside a grove, it brings whoever scans it there (ENC-004).
  def code(circle_id = nil) = sealer.encrypt_and_sign([ @me.id, circle_id && my_circle(circle_id).id ], expires_in: CODE_LIFE, purpose: :friend)

  def scan(token)
    id, circle_id = unseal(token)
    other = Player.find_by(id:) or refuse(:code_expired)
    refuse(:own_code) if other.id == @me.id
    tx do
      both(other)
      refuse(:code_expired) if @me.hidden_from?(other)
      eggs = @me.friend?(other) ? [] : befriend(other)
      circle = other.circles.find_by(id: circle_id) if circle_id && @me.last_wild_on && real?(other)
      Invite.create_or_find_by!(circle:, to: @me) { |i| i.from = other } if circle && !@me.in_circle?(circle)
      { friend: other, eggs:, circle: }
    end
  end

  # A wave, and waving back means you've met (ENC-003, ENC-043). Only to someone in the same place, or in answer to a wave.
  # A newcomer's first one becomes a friend at once (ONB-004).
  def wave(id)
    other = Player.find_by(id:) or refuse(:not_found)
    refuse(:not_found) if other.id == @me.id
    tx do
      both(other)
      refuse(:not_found) if @me.hidden_from?(other)
      refuse(:already_friends) if @me.friend?(other)
      back = Wave.live.exists?(from: other, to: @me)
      refuse(:not_near) unless back || near?(other)
      unless back
        refuse(:waved_already) if Wave.exists?(from: @me, to: other, sent_at: Wave::AGAIN.ago..)
        refuse(:not_today) if parted?(other)
        Wave.upsert({ from_id: @me.id, to_id: other.id, sent_at: Time.current }, unique_by: %i[from_id to_id])
        next { met: false, friend: false }
      end
      meet(other)
      befriend(other) if newcomer?(other)
      Wave.between(@me.id, other.id).delete_all
      { met: true, friend: @me.friend?(other) }
    end
  end

  def unfriend(id)
    other = Player.find_by(id:) or return
    tx do
      both(other)
      ended = Friendship.where(Pair.of(@me.id, id)).delete_all
      Meeting.where(Pair.of(@me.id, id)).delete_all
      Pick.touching(@me.creatures.select(:id)).merge(Pick.touching(other.creatures.select(:id))).delete_all
      Request.live.where(from_id: [ @me.id, id ], to_id: [ @me.id, id ]).update_all(status: "revoked")
      Invite.where(from_id: [ @me.id, id ], to_id: [ @me.id, id ]).delete_all
      # A resident takes the hint and stays away for a month (RES-018).
      Parting.upsert({ player_id: @me.id, resident_id: id, created_at: Time.current }, unique_by: %i[player_id resident_id]) if ended > 0 && other.resident?
    end
  end

  def block(id)
    other = Player.find_by(id:) or refuse(:not_found)
    refuse(:not_found) if other.id == @me.id
    tx do
      both(other)
      unfriend(other.id)
      Block.find_or_create_by!(player_id: @me.id, blocked_id: other.id)
      Wave.between(@me.id, other.id).delete_all
      Visit.where(guest_id: [ @me.id, other.id ], host_id: [ @me.id, other.id ]).delete_all
    end
  end

  def unblock(id) = Block.where(player_id: @me.id, blocked_id: id).delete_all

  # --- Hidden groves: a secret place for real friends, behind the cave. Nobody owns one, anyone in it can invite (CIR-040, CIR-041) ---
  def open_grove(friend_id)
    friend = real_friend(friend_id)
    tx do
      both(friend)
      refuse(:not_friends) unless @me.friend?(friend)
      refuse(:not_found) unless @me.places.include?("cave")
      ours = Circle.where(id: @me.memberships.select(:circle_id))
      shared = ours.where(id: friend.memberships.select(:circle_id)).or(ours.where(id: Invite.where(from: @me, to: friend).select(:circle_id))).order(:created_at).first
      next shared if shared
      # One nobody came to yet is offered again, so they never pile up.
      empty = ours.find { |c| c.memberships.count == 1 && Invite.where(circle: c).none? }
      next empty.tap { |c| Invite.create!(circle: c, from: @me, to: friend) } if empty
      Circle.create!(name: Names.circles(1).first).tap { |c| Membership.create!(circle: c, player: @me); Invite.create!(circle: c, from: @me, to: friend) }
    end
  end

  def invite(circle_id, friend_id)
    friend = real_friend(friend_id)
    tx do
      both(friend)
      circle = my_circle(circle_id)
      refuse(:not_friends) unless @me.friend?(friend)
      refuse(:already_member) if friend.in_circle?(circle)
      Invite.create_or_find_by!(circle:, to: friend) { |i| i.from = @me }
    end
  end

  # Whoever is brought through the door knows the way to the cave from then on.
  def accept_invite(id)
    from = Invite.find_by(id:, to_id: @me.id)&.from or refuse(:not_found)
    tx do
      both(from)
      i = Invite.lock.find_by(id:, to_id: @me.id) or refuse(:not_found)
      refuse(:not_friends) unless @me.friend?(from) && from.in_circle?(i.circle)
      Membership.create_or_find_by!(circle: i.circle, player: @me) { |m| m.invited_by_id = from.id }
      Invite.where(circle: i.circle, to_id: @me.id).delete_all
      @me.update!(places: @me.places | %w[cave])
      i.circle
    end
  end

  def decline_invite(id) = Invite.where(id:, to_id: @me.id).delete_all

  def leave_grove(id)
    tx do
      circle = my_circle(id).lock!
      Membership.where(circle:, player: @me).delete_all
      Invite.where(circle:, from: @me).delete_all
      close_grove(circle.id)
    end
  end

  # The pool: whoever is dipped may lay an egg that glows. The first one always does (CIR-042).
  def dip(id, circle_id)
    tx do
      @me.lock!
      refuse(:not_found) if my_circle(circle_id).memberships.where.not(player_id: [ @me.id, *@me.hidden_ids ]).none?
      c = mine(id)
      refuse(:not_found) unless c.place == "walk" && c.walk_order == 0
      refuse(:not_today) if @me.dipped_at && @me.dipped_at > DIP_WAIT.ago
      @me.update!(dipped_at: Time.current)
      c.update!(dipped: true)
      c
    end
  end

  # --- Where creatures live ---
  # Up to three walk with you, a leader and two more, and one always does (ENC-006).
  def move(id, place, order: nil)
    refuse(:bad_place) unless %w[home walk].include?(place)
    tx do
      @me.lock!
      c = mine(id)
      refuse(:nesting) if c.place == "nest"
      return c if place == c.place && order.nil?
      walkers = @me.creatures.where(place: "walk").where.not(id: c.id).order(:walk_order).lock.to_a
      if place == "walk"
        walkers.pop.update!(place: "home", walk_order: nil) if walkers.size >= Creature::WALKERS
        walkers.insert((order || walkers.size).to_i.clamp(0, walkers.size), c)
      end
      refuse(:last_walker) if place != "walk" && c.place == "walk" && walkers.empty?
      c.update!(place:, walk_order: nil)
      walkers.each_with_index { |w, i| w.update!(walk_order: i) }
      c
    end
  end

  # --- Matching (BRD-014 to BRD-016) ---
  # One creature's answer to another's card. When both said yes and both are rested, they nest at once: the first to pick back gets the match. Every other yes is kept.
  def pick(mine_id, theirs_id, yes)
    owner = Creature.find_by(id: theirs_id)&.owner or refuse(:not_found)
    refuse(:not_found) if owner.id == @me.id
    tx do
      both(owner)
      a, b = lock(mine_id, theirs_id)
      refuse(:not_found) unless a&.owner_id == @me.id && b&.owner_id == owner.id && @me.knows?(owner) && !@me.hidden_from?(owner)
      refuse(:nesting) if a.place == "nest"
      refuse(:not_hatched) unless a.hatched? && a.opened && b.hatched? && b.opened
      refuse(:different_family) unless a.genus == b.genus # BRD-001
      refuse(:related) if a.related?(b)
      Pick.upsert({ from_id: a.id, to_id: b.id, yes:, created_at: Time.current }, unique_by: %i[from_id to_id])
      ready = yes && Pick.exists?(from: b, to: a, yes: true) && [ a, b ].all? { |c| c.free? && !c.cooling? }
      ready && [ @me, owner ].all? { |p| p.creatures.free.count > 1 } ? nest(a, b).find { |e| e.owner_id == @me.id } : nil
    end
  end

  # --- Swaps: with a friend anywhere, or with someone you've met who is right there (TRD-003) ---
  def ask(kind, offered_id, wanted_id)
    refuse(:bad_kind) unless kind == "trade"
    owner = Creature.find_by(id: wanted_id)&.owner or refuse(:not_found)
    refuse(:not_found) if owner.id == @me.id
    tx do
      both(owner)
      ours, theirs = lock(offered_id, wanted_id)
      refuse(:not_found) unless ours&.owner_id == @me.id && theirs&.owner_id == owner.id
      refuse(:not_found) if @me.hidden_from?(owner) || !(@me.friend?(owner) || @me.knows?(owner) && near?(owner))
      refuse(:not_hatched) unless theirs.opened # nobody spoils a hatching
      check_swap(ours, theirs)
      Request.where(offered_id: ours.id, status: "open").where(expires_at: ..Time.current).update_all(status: "expired")
      refuse(:already_asking) if Request.where(offered_id: ours.id, status: "open").exists?
      give_space(owner)
      @me.update!(asked_at: Time.current)
      Request.create!(kind:, from: @me, to: owner, offered: ours, wanted: theirs, expires_at: REQUEST_LIFE.from_now)
    end
  end

  def revoke(id) = Request.live.where(id:, from_id: @me.id).update_all(status: "revoked")
  def decline(id) = Request.live.where(id:, to_id: @me.id).update_all(status: "declined", updated_at: Time.current)

  def accept(id)
    from = Request.live.find_by(id:, to_id: @me.id)&.from or refuse(:not_found)
    tx do
      both(from)
      r = Request.live.lock.find_by(id:, to_id: @me.id) or refuse(:not_found)
      refuse(:not_found) if @me.hidden_from?(from)
      ours, theirs = lock(r.wanted_id, r.offered_id)
      refuse(:changed) unless ours.owner_id == @me.id && theirs.owner_id == r.from_id && @me.knows?(from)
      check_swap(theirs, ours)
      r.update!(status: "accepted")
      swap(theirs, ours)
      closer(from)
      [ theirs ]
    end
  end

  # To a friend. Once a week per creature (TRD-004, TRD-005).
  def give(id, to_id)
    to = Player.find_by(id: to_id) or refuse(:not_found)
    refuse(:not_found) if to.id == @me.id
    tx do
      both(to)
      c = mine(id)
      refuse(:not_found) unless @me.friend?(to) && !@me.hidden_from?(to)
      refuse(:not_hatched) unless c.hatched?
      refuse(:nesting) if c.place == "nest"
      refuse(:last_walker) if c.place == "walk" && @me.creatures.where(place: "walk").count < 2
      refuse(:heirloom) if c.heirloom
      refuse(:gifted_lately) if c.gifted_at && c.gifted_at > GIFT_WAIT.ago
      let_go([ c.id ])
      c.update!(owner: to, gifted_at: Time.current, opened: true, dipped: false, place: "home", walk_order: nil)
      close_ranks
      c
    end
  end

  # Forever (REL-001 to REL-005).
  def release(id)
    tx do
      @me.lock!
      c = mine(id)
      refuse(:heirloom) if c.heirloom
      refuse(:nesting) if c.place == "nest"
      refuse(:last_walker) if c.place == "walk" && @me.creatures.where(place: "walk").count < 2
      let_go([ c.id ])
      c.update!(owner: nil, released_at: Time.current, place: "home", walk_order: nil)
      close_ranks
    end
  end

  # --- Places (ENC-039, ONB-012) ---
  # Friends are told which place someone is in, and only those who share a grove are told about it.
  def go(place)
    ok = place == "meadow" || Meadow::HAUNTS.include?(place) && (@me.resident? || @me.places.include?(place)) || @me.memberships.exists?(circle_id: place[/\A\h{8}-[\h-]{27}\z/])
    refuse(:not_found) unless ok
    @me.update_columns(place:)
  end

  # The phone says so while someone is really playing. Only the server's own clock counts, so nobody can hurry it.
  # Answers with the place a neighbor may now ask them along to, if any.
  def beat
    return if @me.resident?
    tx do
      @me.lock!
      gap = @me.beat_at ? Time.current - @me.beat_at : 0
      @me.update_columns(beat_at: Time.current, played: @me.played + (gap <= BEAT ? gap.round : 0))
      due
    end
  end

  def due
    place, minutes = OUTINGS.find { |p, _| !@me.places.include?(p) }
    place if place && @me.played >= [ own_roll(place).rand(minutes) * 60, @me.ask_after ].max
  end

  # Someone takes you to a place, and it's yours from then on. A neighbor can once it's time. A real friend can at any time: to the cave, or anywhere they have been (ENC-044).
  def discover(place, with_id)
    who = Player.find_by(id: with_id)
    tx do
      @me.lock!
      refuse(:not_friends) unless who && @me.friend?(who)
      next @me if @me.places.include?(place)
      refuse(:not_found) unless Meadow::HAUNTS.include?(place) && (real?(who) ? place == "cave" || who.places.include?(place) : due == place)
      @me.update!(places: @me.places | [ place ], ask_after: @me.played + 10 * 60)
      @me
    end
  end

  # "Not now", or walking away. They ask again after some more play.
  def not_now = @me.update_columns(ask_after: @me.played + rand(6 * 60..9 * 60))

  # Erases the player. Creatures stay in family histories as released (REL-003).
  def erase
    tx do
      @me.lock!
      ids = @me.creatures.pluck(:id)
      groves = @me.memberships.pluck(:circle_id)
      Pick.touching(ids).delete_all
      Request.where(from_id: @me.id).or(Request.where(to_id: @me.id)).delete_all
      Invite.where(from_id: @me.id).or(Invite.where(to_id: @me.id)).delete_all
      Membership.where(invited_by_id: @me.id).update_all(invited_by_id: nil)
      Membership.where(player_id: @me.id).delete_all
      groves.each { |g| close_grove(g) }
      [ Friendship, Meeting ].each { |m| m.where(low_id: @me.id).or(m.where(high_id: @me.id)).delete_all }
      Block.where(player_id: @me.id).or(Block.where(blocked_id: @me.id)).delete_all
      Wave.where(from_id: @me.id).or(Wave.where(to_id: @me.id)).delete_all
      Parting.where(player_id: @me.id).or(Parting.where(resident_id: @me.id)).delete_all
      Visit.where(guest_id: @me.id).or(Visit.where(host_id: @me.id)).delete_all
      Creature.where(id: ids).update_all(owner_id: nil, released_at: Time.current, place: "home", walk_order: nil)
      @me.destroy!
    end
  end

  private

  FIRST = 3
  def first_families = Genetics::SPECIES.keys.sample(FIRST, random: own_roll("families"))
  def own_roll(what) = Random.new(OpenSSL::HMAC.hexdigest("SHA256", Rails.application.key_generator.generate_key("first eggs", 32), "#{@me.id} #{what}").to_i(16))
  def first_egg(genus)
    roll = own_roll(genus)
    slot, gene = Genetics::HEIRLOOMS.sample(random: roll)
    seed = roll.rand(Genetics::M + 1)
    { species: Genetics::SPECIES[genus].sample(random: roll), seed:, slots: Genetics.varied(seed).merge(slot => [ gene, gene ]) }
  end

  def tx(&) = ApplicationRecord.transaction(&)
  def refuse(code) = raise(Refused, code)
  def sealer = @sealer ||= ActiveSupport::MessageEncryptor.new(Rails.application.key_generator.generate_key("friend code", 32), cipher: "aes-256-gcm")
  def unseal(token) = sealer.decrypt_and_verify(token.to_s, purpose: :friend) rescue nil
  def my_circle(id) = @me.circles.find_by(id:) || refuse(:not_found)

  # In the same meadow or place, or in a grove you share.
  def near?(other) = Meadow.together?(@me, other) || @me.memberships.exists?(circle_id: other.memberships.select(:circle_id))
  def meet(other)
    Meeting.insert({ **Pair.of(@me.id, other.id), created_at: Time.current }, unique_by: %i[low_id high_id])
    Parting.where(player: [ @me, other ], resident: [ @me, other ]).delete_all
  end
  # The very first friend of either one. The same whoever they are, so it tells a resident nothing (RES-015).
  def newcomer?(other) = !real?(other) && [ @me, other ].any? { |p| !p.first_friend_paid }
  # Two real people. That kind of friendship is only ever made in person (CIR-002).
  def real?(other) = !@me.resident? && !other.resident?
  def real_friend(id) = Player.find_by(id:).then { |p| p && p.id != @me.id && real?(p) && @me.friend?(p) ? p : refuse(:not_friends) }
  # A swap or a match with a resident puts them on the friends list (ENC-043).
  def closer(other) = real?(other) || @me.friend?(other) || befriend(other)
  def close_grove(id) = Membership.exists?(circle_id: id) || (Invite.where(circle_id: id).delete_all; Circle.where(id:).delete_all)

  def mine(id)
    Creature.lock.find_by(id:, owner_id: @me.id) || refuse(:not_found)
  end

  # Both players' own locks, always in the same order. Blocks, friendships and memberships can't change while they're held.
  def both(other)
    Player.where(id: [ @me.id, other.id ]).order(:id).lock.load
    [ @me, other ].each(&:reload)
  rescue ActiveRecord::RecordNotFound
    refuse(:not_found)
  end

  # Always locks in the same order, so two trades can't wait on each other.
  def lock(*ids)
    found = Creature.where(id: ids).order(:id).lock.index_by(&:id)
    ids.map { |i| found[i] }
  end

  def egg(genus:, species:, owner: @me, seed: Genetics.seed, hatches_at: Time.current, varied: false, **rest)
    slots = varied ? Genetics.varied(seed) : Genetics.wild(seed)
    slots = yield(slots) if block_given?
    Creature.create!(owner:, genus:, species:, seed:, slots:, version: varied ? Genetics::VARIED : Genetics::VERSION, hatches_at:, opened: false, **rest)
  end

  # A player's first friend ever brings them an egg, of the same species as any one of that friend's creatures. It has its own genes, so the two can breed (ONB-004, ONB-006, ONB-007).
  # With no creature to go by yet, the egg waits for the next friend.
  def befriend(other)
    Friendship.create!(Pair.of(@me.id, other.id))
    meet(other)
    kinds = [ [ @me, other ], [ other, @me ] ].to_h { |p, friend| [ p, p.first_friend_paid ? nil : like(friend) ] }.compact
    kinds.map do |p, like|
      p.update!(first_friend_paid: true)
      order = p.creatures.where(place: "walk").maximum(:walk_order).to_i + 1
      walks = p.creatures.where(place: "walk").count < Creature::WALKERS   # it comes along if there is room, so a new player walks with two
      egg(genus: like.genus, species: like.species, owner: p, place: walks ? "walk" : "home", walk_order: walks ? order : nil)
    end
  end

  # One that's out and rested if they can, so the two could match, and never one that would spoil a hatching if there is another.
  def like(friend)
    l = friend.creatures.select(&:hatched?)
    [ l.select { |c| c.free? && !c.cooling? }, l.select(&:opened), l ].find(&:any?)&.sample(random: SecureRandom)
  end

  def parted?(other) = @me.resident? && Parting.recent.exists?(player: other, resident: @me)

  LEFT_LYING = 3              # unanswered, and residents leave that person be until they answer one, or a month passes (RES-018)

  # Each resident paces itself, but only the server can see what all of them add up to: two asks in any day. It works the same whoever is asked, so it tells a resident nothing (RES-015).
  def give_space(other)
    return unless @me.resident?
    refuse(:not_today) if parted?(other)
    refuse(:not_today) if other.reached_before && other.reached_before > 1.day.ago
    theirs = Request.where(to: other, from_id: Player.residents.select(:id), created_at: 30.days.ago..)
    answered = theirs.where(status: %w[accepted declined]).maximum(:updated_at) || 30.days.ago
    lying = theirs.where(status: %w[open expired], created_at: answered..).count
    refuse(:not_today) if lying >= LEFT_LYING
    other.update_columns(reached_before: other.reached_at, reached_at: Time.current)
  end

  # Someone always walks in front. If nobody is left, whoever is free at home comes along.
  def close_ranks(player = @me)
    walk = player.creatures.where(place: "walk").order(:walk_order).to_a.presence || player.creatures.free.order(:created_at).limit(1).to_a
    walk.each_with_index { |w, i| w.update!(place: "walk", walk_order: i) }
  end

  # Before a creature changes hands or goes to nest: nobody is still waiting to swap for it.
  def close_requests(ids) = Request.live.touching(ids).update_all(status: "revoked")
  def let_go(ids) = close_requests(ids).then { Pick.touching(ids).delete_all }

  def check_swap(a, b)
    refuse(:not_hatched) unless a.hatched? && b.hatched?
    refuse(:nesting) if [ a, b ].any? { |c| c.place == "nest" }
    refuse(:heirloom) if a.heirloom || b.heirloom # TRD-008
  end

  # Each takes the other's place.
  def swap(a, b)
    let_go([ a.id, b.id ])
    was_a, was_b = [ a, b ].map { |c| c.attributes.slice("owner_id", "place", "walk_order") }
    a.update!(**was_b, opened: true, dipped: false)
    b.update!(**was_a, opened: true, dipped: false)
  end

  def offspring(a, b, owner_id, novel:, **rest)
    seed = Genetics.fresh(a.slots, b.slots, a.species, b.species, novel:)
    child = Genetics.breed(a.slots, b.slots, a.species, b.species, seed, novel:)
    Creature.create!(owner_id:, genus: a.genus, species: child[:species], slots: child[:slots], mutated: child[:mutated], seed:, version: Genetics::VERSION, novel:,
      parent_a: a, parent_b: b, generation: [ a.generation, b.generation ].max + 1, opened: false, **rest)
  end

  # Both creatures go home to nest until their owner has watched the egg hatch. Both players get an egg, rolled separately (BRD-008, COL-016).
  def nest(a, b)
    close_requests([ a.id, b.id ])
    Pick.where(from: a, to: b).or(Pick.where(from: b, to: a)).delete_all
    novel = !a.bred_with?(b)
    eggs = [ a, b ].map { |mine| offspring(a, b, mine.owner_id, novel:, glows: glowing?(mine), hatches_at: INCUBATION.from_now, place: "nest") }
    [ a, b ].each { |c| c.update!(place: "nest", walk_order: nil, dipped: false, ready_at: (4 + 3 * c.breeds).hours.from_now, breeds: c.breeds + 1) } # BRD-002
    [ a, b ].each { |c| close_ranks(c.owner) }
    closer(a.owner_id == @me.id ? b.owner : a.owner)
    Player.where(id: eggs.select(&:glows).map(&:owner_id)).update_all(glowed: true)
    CountDescendantsJob.perform_later(eggs.map(&:id))
    eggs
  end

  # A look from the pool, not a gene, so it is never passed on (CIR-042).
  def glowing?(parent) = parent.dipped && (!Player.where(id: parent.owner_id).pick(:glowed) || SecureRandom.random_number < GLOWS)
end
