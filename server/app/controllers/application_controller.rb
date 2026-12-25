class ApplicationController < ActionController::API
  include ActionController::HttpAuthentication::Token::ControllerMethods
  before_action :identify
  rate_limit to: 240, within: 1.minute, by: -> { @me&.id || request.remote_ip }, with: -> { render_code(:slow_down, 429) }
  rescue_from(Refused) { |e| render_code(e.code, e.code == "not_found" ? 404 : 422) }
  rescue_from(ActionController::ParameterMissing) { render_code(:missing, 400) }
  rescue_from(ActiveRecord::Deadlocked, ActiveRecord::LockWaitTimeout, ActiveRecord::RecordNotUnique) { render_code(:try_again, 409) }

  private

  # The app keeps a random key made on first launch. The server stores only its digest (PRV-001, QLT-005).
  def identify
    @me = authenticate_with_http_token { |key, _| Player.find_by(key_digest: Player.digest(key)) if key.is_a?(String) }
    return render_code(:unknown_player, 401) unless @me
    @me.update_column(:seen_at, Time.current) if @me.seen_at.nil? || @me.seen_at < 5.minutes.ago
  end

  def play = @play ||= Play.new(@me)
  def render_code(code, status) = render(json: { error: code }, status:)
  def id(name = :id) = params.require(name).to_s.then { |v| v.match?(/\A\h{8}-\h{4}-\h{4}-\h{4}-\h{12}\z/) ? v : raise(Refused, :not_found) }
  def leave = params[:leave] == true
end
