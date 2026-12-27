# Everything a player can do. Each move checks the rules, then happens completely or not at all.
class Play
  CODE_LIFE = 30.seconds       # ENC-008
  REQUEST_LIFE = 24.hours      # TRD-006, BRD-009
  INCUBATION = 5.minutes       # BRD-007
  GIFT_WAIT = 7.days           # TRD-004
  FIRST_WAIT = 30.minutes      # BRD-005
  NAME_LIFE = 10.minutes

  def initialize(player) = @me = player

  # The three eggs a new player picks from. Worked out from the player and a server secret, so the egg you pick is the one that hatches, and asking again never gives a better one.
  def first_eggs = first_families.map { |genus| Creature.new(genus:, **first_egg(genus).slice(:species, :slots), hatches_at: 1.minute.from_now) }

  # The first egg holds an heirloom. The guide brings an unrelated creature of the same genus (ONB-001, ONB-010, GEN-016).
  def start(genus)
    species = Genetics::SPECIES[genus] or refuse(:unknown_genus)
    refuse(:unknown_genus) unless first_families.include?(genus)
    picked = first_egg(genus)
    tx do
      @me.lock!
      refuse(:already_started) if @me.last_wild_on
      first = egg(genus:, species: picked[:species], seed: picked[:seed], varied: true, place: "walk", walk_order: 0, heirloom: true) { picked[:slots] }
      kind, seed = Genetics.guide(first.slots, first.species, species - [ first.species ])
      guide = egg(genus:, species: kind, seed:, varied: true, owner: nil, released_at: Time.current)
      @me.update!(last_wild_on: Date.current, guide:)
      [ first ]
    end
  end

  # The second egg, bred with the guide, once. It hatches at once and nobody has to rest, so a first friend can breed right away (ONB-002).
  def guide_egg
    tx do
      @me.lock!
      guide = @me.guide or refuse(:no_guide)
      first = @me.creatures.where(heirloom: true).order(:created_at).first!
      walkers = @me.creatures.where(place: "walk").count
      room = walkers < Creature::WALKERS
      child = offspring(first, guide, @me.id, novel: true, once: true, hatches_at: Time.current, place: room ? "walk" : "home", walk_order: room ? walkers : nil)
      @me.update!(guide: nil)
      CountDescendantsJob.perform_later([ child.id ])
      child
    end
  end

  # The player watched it hatch.
  def open(id) = tx { mine(id).tap { |c| c.hatched? ? c.update!(opened: true) : refuse(:not_hatched) } }

  # --- Friends, only in person (ENC-003, ENC-004) ---
  # Encrypted, so a code gives away nothing about who made it.
  # Made inside a circle, it brings whoever scans it there (ENC-004).
  def code(circle_id = nil) = sealer.encrypt_and_sign([ @me.id, circle_id && my_circle(circle_id).id ], expires_in: CODE_LIFE, purpose: :friend)

  def scan(token)
    id, circle_id = unseal(token)
    other = Player.find_by(id:) or refuse(:code_expired)
    refuse(:own_code) if other.id == @me.id
    tx do
      both(other)
      refuse(:code_expired) if @me.hidden_from?(other)
      eggs = @me.friend?(other) ? [] : befriend(other)
      circle = other.circles.find_by(id: circle_id) if circle_id && @me.last_wild_on
      Invite.create_or_find_by!(circle:, to: @me) { |i| i.from = other } if circle && !@me.in_circle?(circle)
      { friend: other, eggs:, circle: }
    end
  end

  # A wave, and waving back makes friends. Only to someone in the same meadow, or in answer to a wave (ENC-003).
  def wave(id)
    other = Player.find_by(id:) or refuse(:not_found)
    refuse(:not_found) if other.id == @me.id
    tx do
      both(other)
      refuse(:not_found) if @me.hidden_from?(other)
      refuse(:already_friends) if @me.friend?(other)
      back = Wave.live.exists?(from: other, to: @me)
      refuse(:not_near) unless back || Meadow.together?(@me, other)
      unless back
        refuse(:waved_already) if Wave.exists?(from: @me, to: other, sent_at: Wave::AGAIN.ago..)
        refuse(:not_today) if parted?(other)
        Wave.upsert({ from_id: @me.id, to_id: other.id, sent_at: Time.current }, unique_by: %i[from_id to_id])
        next { friend: false }
      end
      befriend(other)
      Wave.between(@me.id, other.id).delete_all
      { friend: true }
    end
  end

  def unfriend(id)
    other = Player.find_by(id:) or return
    tx do
      both(other)
      ended = Friendship.where(Pair.of(@me.id, id)).delete_all
      Request.live.where(circle_id: nil, from_id: [ @me.id, id ], to_id: [ @me.id, id ]).update_all(status: "revoked")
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
      Request.live.where(from_id: [ @me.id, other.id ], to_id: [ @me.id, other.id ]).update_all(status: "revoked")
    end
  end

  def unblock(id) = Block.where(player_id: @me.id, blocked_id: id).delete_all

  # --- Circles: nobody owns one, anyone can invite a friend (CIR-002, CIR-036) ---
  def circle_names = Names.circles.map { |name| { name:, ticket: verifier.generate([ @me.id, name ], expires_in: NAME_LIFE, purpose: :circle) } }

  def start_circle(ticket, creature_id)
    owner, name = verifier.verified(ticket.to_s, purpose: :circle)
    refuse(:name_expired) unless owner == @me.id
    tx { Circle.create!(name:).tap { |c| enter(c, creature_id, nil) } }
  end

  def invite(circle_id, friend_id)
    friend = Player.find_by(id: friend_id) or refuse(:not_friends)
    refuse(:not_friends) if friend.id == @me.id
    tx do
      both(friend)
      circle = my_circle(circle_id)
      refuse(:not_friends) unless @me.friend?(friend)
      refuse(:already_member) if friend.in_circle?(circle)
      give_space(friend)
      @me.update!(asked_at: Time.current)
      Invite.create_or_find_by!(circle:, to: friend) { |i| i.from = @me }
    end
  end

  def accept_invite(id, creature_id)
    from = Invite.find_by(id:, to_id: @me.id)&.from or refuse(:not_found)
    tx do
      both(from)
      i = Invite.lock.find_by(id:, to_id: @me.id) or refuse(:not_found)
      refuse(:not_friends) unless @me.friend?(i.from) && i.from.in_circle?(i.circle) # CIR-010
      enter(i.circle, creature_id, i.from_id)
      Invite.where(circle: i.circle, to_id: @me.id).delete_all
      note(i.circle, "joined")
      i.circle
    end
  end

  def decline_invite(id) = Invite.where(id:, to_id: @me.id).delete_all

  # --- Where creatures live ---
  # Taking the last one out of a circle means leaving it, so the app must ask first (CIR-006, CIR-034).
  def move(id, place, circle_id: nil, leave: false, order: nil)
    refuse(:bad_place) unless %w[home walk circle].include?(place)
    circle = my_circle(circle_id) if place == "circle"
    tx do
      @me.lock!
      c = mine(id)
      was = c.circle_id
      return c if place == c.place && was == circle&.id && order.nil?
      walkers = @me.creatures.where(place: "walk").where.not(id: c.id).order(:walk_order).lock.to_a
      if place == "walk"
        walkers.pop.update!(place: "home", walk_order: nil) if walkers.size >= Creature::WALKERS
        walkers.insert((order || walkers.size).to_i.clamp(0, walkers.size), c)
      end
      refuse(:last_walker) if place != "walk" && c.place == "walk" && walkers.empty?
      Request.live.touching(c.id).where.not(circle_id: nil).update_all(status: "revoked") if was && was != circle&.id # between friends it doesn't matter where it lives
      c.update!(place:, circle_id: circle&.id, listed: c.listed && was == circle&.id, walk_order: nil)
      walkers.each_with_index { |w, i| w.update!(walk_order: i) }
      changed(was)
      settle(was, @me, leave:) if was && was != circle&.id
      c
    end
  end

  # --- The Swap Table (TRD-009, TRD-010) ---
  def list(id, on)
    tx do
      c = mine(id)
      refuse(:not_in_circle) unless c.place == "circle"
      refuse(:heirloom) if c.heirloom
      close_requests(c.id, wanted_only: true, kind: "trade") unless on
      c.update!(listed: on)
      changed
      c
    end
  end

  # --- Asking to trade or breed: friends anywhere, anyone else inside a circle you share (BRD-006, TRD-003) ---
  def ask(kind, offered_id, wanted_id)
    refuse(:bad_kind) unless %w[trade breed].include?(kind)
    owner = Creature.find_by(id: wanted_id)&.owner or refuse(:not_found)
    refuse(:not_found) if owner.id == @me.id
    tx do
      both(owner)
      ours, theirs = lock(offered_id, wanted_id)
      refuse(:not_found) unless ours&.owner_id == @me.id && theirs&.owner_id == owner.id
      refuse(:not_found) if @me.hidden_from?(owner)
      circle = @me.circles.find_by(id: theirs.circle_id) if theirs.circle_id
      if @me.friend?(owner) then circle = nil if kind == "breed" && ours.circle_id != theirs.circle_id
      elsif circle.nil? then refuse(:not_found)
      end
      refuse(:not_hatched) unless theirs.opened # nobody spoils a hatching
      check(kind, ours, theirs, circle)
      Request.where(offered_id: ours.id, status: "open").where(expires_at: ..Time.current).update_all(status: "expired")
      refuse(:already_asking) if Request.where(offered_id: ours.id, status: "open").exists?
      wait_turn(owner.id) if kind == "breed"
      give_space(owner)
      @me.update!(asked_at: Time.current)
      Request.create!(kind:, circle:, from: @me, to: owner, offered: ours, wanted: theirs, expires_at: REQUEST_LIFE.from_now)
    end
  end

  # Your own two, anywhere you keep them. One egg: the second belongs to a second player (BRD-008).
  def breed_own(a_id, b_id)
    tx do
      @me.lock!
      a, b = lock(a_id, b_id)
      refuse(:not_found) unless a && b && a.id != b.id && [ a, b ].all? { |c| c.owner_id == @me.id }
      check_breed(a, b)
      close_requests([ a.id, b.id ], kind: "breed")
      hatchlings(a, b, a.circle_id == b.circle_id ? a.circle : nil, parents: [ a ])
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
      refuse(:changed) unless ours.owner_id == @me.id && theirs.owner_id == r.from_id && (r.circle ? ours.circle_id == r.circle_id && r.from.in_circle?(r.circle) && @me.in_circle?(r.circle) : @me.friend?(from))
      check(r.kind, theirs, ours, r.circle)
      r.update!(status: "accepted")
      r.kind == "trade" ? swap(theirs, ours, r.circle) : hatchlings(theirs, ours, r.circle)
    end
  end

  # To a friend anywhere, or to anyone in a circle you share. Once a week per creature (TRD-004, TRD-005).
  def give(id, to_id, leave: false)
    to = Player.find_by(id: to_id) or refuse(:not_found)
    refuse(:not_found) if to.id == @me.id
    tx do
      both(to)
      c = mine(id)
      was = c.circle
      shared = was && to.in_circle?(was)
      refuse(:not_found) unless (shared || @me.friend?(to)) && !@me.hidden_from?(to)
      refuse(:not_hatched) unless c.hatched?
      refuse(:last_walker) if c.place == "walk" && @me.creatures.where(place: "walk").count < 2
      refuse(:heirloom) if c.heirloom
      refuse(:gifted_lately) if c.gifted_at && c.gifted_at > GIFT_WAIT.ago
      close_requests(c.id)
      c.update!(owner: to, gifted_at: Time.current, listed: false, opened: true, **(shared ? {} : { place: "home", circle_id: nil, walk_order: nil }))
      close_ranks
      note(was, "gifted", c) if shared
      changed(was&.id)
      settle(was.id, @me, leave:) if was
      c
    end
  end

  # Forever (REL-001 to REL-005).
  def release(id, leave: false)
    tx do
      @me.lock!
      c = mine(id)
      refuse(:heirloom) if c.heirloom
      refuse(:last_walker) if c.place == "walk" && @me.creatures.where(place: "walk").count < 2
      was = c.circle_id
      close_requests(c.id)
      c.update!(owner: nil, released_at: Time.current, place: "home", circle_id: nil, listed: false, walk_order: nil)
      close_ranks
      changed(was)
      settle(was, @me, leave:) if was
    end
  end

  # Only friends are told which place someone is in (ENC-039).
  def go(place)
    refuse(:not_found) unless [ "meadow", *Meadow::HAUNTS ].include?(place)
    @me.update_columns(place:)
  end

  # Erases the player. Creatures stay in family histories as released (REL-003).
  def erase
    tx do
      @me.lock!
      changed
      ids = @me.creatures.pluck(:id)
      Request.where(from_id: @me.id).or(Request.where(to_id: @me.id)).delete_all
      Invite.where(from_id: @me.id).or(Invite.where(to_id: @me.id)).delete_all
      Membership.where(invited_by_id: @me.id).update_all(invited_by_id: nil)
      Membership.where(player_id: @me.id).delete_all
      [ Friendship, PairWait ].each { |m| m.where(low_id: @me.id).or(m.where(high_id: @me.id)).delete_all }
      Block.where(player_id: @me.id).or(Block.where(blocked_id: @me.id)).delete_all
      Wave.where(from_id: @me.id).or(Wave.where(to_id: @me.id)).delete_all
      Parting.where(player_id: @me.id).or(Parting.where(resident_id: @me.id)).delete_all
      Visit.where(guest_id: @me.id).or(Visit.where(host_id: @me.id)).delete_all
      Creature.where(id: ids).update_all(owner_id: nil, released_at: Time.current, place: "home", circle_id: nil, listed: false, walk_order: nil)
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
  def verifier = Rails.application.message_verifier(:play)
  def sealer = @sealer ||= ActiveSupport::MessageEncryptor.new(Rails.application.key_generator.generate_key("friend code", 32), cipher: "aes-256-gcm")
  def unseal(token) = sealer.decrypt_and_verify(token.to_s, purpose: :friend) rescue nil
  def my_circle(id) = @me.circles.find_by(id:) || refuse(:not_found)
  def note(circle, kind, creature = nil) = Event.create!(circle:, kind:, player: @me, species: creature&.species, created_at: Time.current).tap { circle.touch }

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

  # Tells every circle that can see this player that something is different.
  def changed(*also) = Circle.where(id: @me.memberships.select(:circle_id)).or(Circle.where(id: also.compact)).touch_all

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
    Parting.where(player: [ @me, other ], resident: [ @me, other ]).delete_all
    kinds = [ [ @me, other ], [ other, @me ] ].to_h { |p, friend| [ p, p.first_friend_paid ? nil : like(friend) ] }.compact
    kinds.map { |p, like| p.update!(first_friend_paid: true); egg(genus: like.genus, species: like.species, owner: p, place: "home") }
  end

  # One they've already met, if they can, so the egg doesn't spoil a hatching.
  def like(friend) = friend.creatures.select(&:hatched?).then { |l| l.select(&:opened).presence || l }.sample(random: SecureRandom)

  def parted?(other) = @me.resident? && Parting.recent.exists?(player: other, resident: @me)

  LEFT_LYING = 3              # unanswered, and residents leave that person be until they answer one, or a month passes (RES-018)

  # Each resident paces itself, but only the server can see what all of them add up to: two asks or invitations in any day. It works the same whoever is asked, so it tells a resident nothing (RES-015).
  def give_space(other)
    return unless @me.resident?
    refuse(:not_today) if parted?(other)
    refuse(:not_today) if other.reached_before && other.reached_before > 1.day.ago
    theirs = Request.where(to: other, from_id: Player.residents.select(:id), created_at: 30.days.ago..)
    answered = theirs.where(status: %w[accepted declined]).maximum(:updated_at) || 30.days.ago
    lying = theirs.where(status: %w[open expired], created_at: answered..).count + Invite.where(to: other, from_id: Player.residents.select(:id), created_at: 30.days.ago..).count
    refuse(:not_today) if lying >= LEFT_LYING
    other.update_columns(reached_before: other.reached_at, reached_at: Time.current)
  end

  def enter(circle, creature_id, invited_by_id)
    Membership.create_or_find_by!(circle:, player: @me) { |m| m.invited_by_id = invited_by_id }
    @me.circles.reset
    move(creature_id, "circle", circle_id: circle.id)
    circle.touch
  end

  # Someone always walks in front.
  def close_ranks = @me.creatures.where(place: "walk").order(:walk_order).each_with_index { |w, i| w.update!(walk_order: i) }

  def settle(circle_id, player, leave: false)
    return if Creature.where(owner_id: player.id, circle_id:).exists?
    refuse(:last_in_circle) unless leave
    Membership.where(circle_id:, player_id: player.id).delete_all
    Request.live.where(circle_id:).merge(Request.where(from_id: player.id).or(Request.where(to_id: player.id))).update_all(status: "revoked")
    Invite.where(circle_id:, from_id: player.id).delete_all
    Circle.where(id: circle_id).touch_all
  end

  def close_requests(ids, wanted_only: false, kind: nil)
    open = wanted_only ? Request.live.where(wanted_id: ids) : Request.live.touching(ids)
    (kind ? open.where(kind:) : open).update_all(status: "revoked")
  end

  def check(kind, a, b, circle)
    refuse(:not_hatched) unless a.hatched? && b.hatched?
    return (refuse(:heirloom) if a.heirloom || b.heirloom) if kind == "trade" # TRD-008
    refuse(:not_in_circle) if circle && [ a, b ].any? { |c| c.circle_id != circle.id } # CIR-003
    check_breed(a, b)
  end

  def check_breed(a, b)
    refuse(:not_hatched) unless a.hatched? && b.hatched?
    refuse(:different_family) unless a.genus == b.genus # BRD-001
    refuse(:resting) if a.cooling? || b.cooling?
    refuse(:related) if a.related?(b)
  end

  # The wait between two players doubles with each breeding request and eases a step a day when quiet (BRD-005).
  def wait_turn(other_id)
    pair = PairWait.lock.find_by(Pair.of(@me.id, other_id))
    return PairWait.create!(**Pair.of(@me.id, other_id), step: 0, last_at: Time.current) unless pair
    quiet = Time.current - pair.last_at
    step = [ pair.step - (quiet / 1.day).floor, 0 ].max
    refuse(:too_soon) if quiet < FIRST_WAIT * (2**step)
    pair.update!(step: quiet >= 1.day && step.zero? ? 0 : step + 1, last_at: Time.current)
  end

  # Each takes the other's place, so nobody drops out of a circle by trading.
  def swap(a, b, circle)
    close_requests([ a.id, b.id ])
    keep = %w[owner_id place circle_id walk_order]
    was_a, was_b = a.attributes.slice(*keep), b.attributes.slice(*keep)
    a.update!(**was_b, listed: false, opened: true)
    b.update!(**was_a, listed: false, opened: true)
    changed(was_a["circle_id"], was_b["circle_id"])
    note(circle, "traded", a) if circle
    [ a ]
  end

  def offspring(a, b, owner_id, novel:, once: false, **rest)
    seed = Genetics.fresh(a.slots, b.slots, a.species, b.species, novel:, once:)
    child = Genetics.breed(a.slots, b.slots, a.species, b.species, seed, novel:)
    Creature.create!(owner_id:, genus: a.genus, species: child[:species], slots: child[:slots], mutated: child[:mutated], seed:, version: Genetics::VERSION, novel:,
      parent_a: a, parent_b: b, generation: [ a.generation, b.generation ].max + 1, opened: false, **rest)
  end

  # Both players get an egg, rolled separately (BRD-008). It starts life where that player's parent lives (CIR-034).
  def hatchlings(a, b, circle, parents: [ a, b ])
    novel = !a.bred_with?(b)
    eggs = parents.map do |parent|
      offspring(a, b, parent.owner_id, novel:, hatches_at: INCUBATION.from_now, place: parent.place == "walk" ? "home" : parent.place, circle_id: parent.circle_id)
    end
    [ a, b ].each { |c| c.update!(ready_at: (4 + 3 * c.breeds).hours.from_now, breeds: c.breeds + 1) } # BRD-002
    changed(a.circle_id, b.circle_id)
    note(circle, "bred", a) if circle
    CountDescendantsJob.perform_later(eggs.map(&:id))
    eggs.select { |e| e.owner_id == @me.id }
  end
end
