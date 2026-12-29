module V1
  # For the program that plays the residents. Everything else it does goes through the same doors as a phone (RES-002).
  class ResidentsController < ApplicationController
    skip_before_action :identify
    before_action { render_code(:unknown_player, 401) unless residents_key? }

    def index = render(json: { wanted: Meadow.wanted, numbers: Player.residents.order(:resident_number).pluck(:resident_number) })

    # Who has a wave, a request or a pick to answer, whoever sent it, so nobody waits for long (RES-019). Each has a name of its own, to answer it once.
    def waiting
      waves = Wave.live.joins(:to).merge(Player.residents).pluck("players.resident_number", :from_id, :sent_at).map { |n, from, at| [ n, "wave #{from} #{at.to_f}" ] }
      asks = Request.live.joins(:to).merge(Player.residents).pluck("players.resident_number", "requests.id").map { |n, id| [ n, id ] }
      picks = Deck.unanswered.map { |n, id| [ n, id ] }
      render json: { waves:, asks:, picks: }
    end

    # Nobody can sign in with its own key: what is stored is no key's digest.
    def create
      number = Player.residents.maximum(:resident_number).to_i + 1
      Player.create!(key_digest: "resident:#{SecureRandom.hex(16)}", name: Names.player, resident_number: number)
      render json: { number: }, status: :created
    end
  end
end
