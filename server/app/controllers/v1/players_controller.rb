module V1
  class PlayersController < ApplicationController
    skip_before_action :identify, only: :create
    rate_limit to: 300, within: 1.hour, only: :create, name: "signup", by: -> { visitor }, # a whole school shares one address
      with: -> { render_code(:slow_down, 429) }

    # Safe to repeat: the same key always gives the same player.
    def create
      key = params.require(:key).to_s
      return render_code(:weak_key, 422) unless key.match?(/\A[A-Za-z0-9_-]{43,128}\z/)
      @me = Player.find_by(key_digest: Player.digest(key)) || Player.create!(key_digest: Player.digest(key), name: Names.player)
      render json: View.new(@me).world, status: :created
    end

    def show = render(json: View.new(@me).world)

    def eggs = render(json: { eggs: @me.last_wild_on ? [] : play.first_eggs.map { |e| e.as_seen.slice(:genus, :looks) } })
    def start = render(json: { creatures: play.start(params.require(:genus)).map(&:as_mine) }, status: :created)
    def place = play.go(params.require(:place).to_s).then { head :no_content }
    # The place a neighbor may now ask them along to, if it's time (ONB-012).
    def beat = render(json: { due: play.beat })
    def discover = render(json: { places: play.discover(params.require(:place).to_s, id(:player_id)).places })
    def not_now = play.not_now.then { head :no_content }
    def destroy = play.erase.then { head :no_content }
  end
end
