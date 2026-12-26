module V1
  class PlayersController < ApplicationController
    skip_before_action :identify, only: :create
    rate_limit to: 300, within: 1.hour, only: :create, name: "signup", by: -> { visitor }, # a whole school shares one address
      with: -> { render_code(:slow_down, 429) }

    # Safe to repeat: the same key always gives the same player.
    def create
      key = params.require(:key).to_s
      return render_code(:weak_key, 422) unless key.match?(/\A[A-Za-z0-9_-]{43,128}\z/)
      resident = params.key?(:residents_key)
      return render_code(:unknown_player, 401) if resident && !Player.resident_key?(params[:residents_key])
      @me = Player.find_by(key_digest: Player.digest(key)) || Player.create!(key_digest: Player.digest(key), name: Names.player, resident:)
      render json: View.new(@me).world, status: :created
    end

    def show
      play.wild_eggs
      render json: View.new(@me.reload).world
    end

    def start = render(json: { creatures: play.start(params.require(:genus)).map(&:as_mine), guide: @me.guide.as_seen }, status: :created)
    def guide_egg = render(json: { creatures: [ play.guide_egg.as_mine ] }, status: :created)
    def destroy = play.erase.then { head :no_content }
  end
end
