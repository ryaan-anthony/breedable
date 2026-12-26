module V1
  # For the program that plays the residents. Everything else it does goes through the same doors as a phone (RES-002).
  class ResidentsController < ApplicationController
    skip_before_action :identify
    before_action { render_code(:unknown_player, 401) unless residents_key? }

    def index = render(json: { wanted: Meadow.wanted, numbers: Player.residents.order(:resident_number).pluck(:resident_number) })

    # Nobody can sign in with its own key: what is stored is no key's digest.
    def create
      number = Player.residents.maximum(:resident_number).to_i + 1
      Player.create!(key_digest: "resident:#{SecureRandom.hex(16)}", name: Names.player, resident_number: number)
      render json: { number: }, status: :created
    end
  end
end
