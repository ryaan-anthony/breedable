module V1
  class MeadowController < ApplicationController
    skip_before_action :identify, only: :residents
    def show = render(json: View.new(@me).meadow)
    def wave = render(json: play.wave(id), status: :created)

    # How many residents the world needs right now. Only for the program that plays them.
    def residents
      return render_code(:unknown_player, 401) unless authenticate_with_http_token { |key, _| Player.resident_key?(key) }
      render json: { wanted: Meadow.wanted, here: Meadow.here }
    end
  end
end
