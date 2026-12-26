# The phone app's pages come from inside the app, so its calls count as coming from another site. Any site may ask, because every call needs the player's own key and no cookies are used.
class PhoneApp
  HEADERS = { "access-control-allow-origin" => "*", "access-control-allow-headers" => "authorization, content-type", "access-control-allow-methods" => "GET, POST, PATCH, DELETE", "access-control-max-age" => "7200" }.freeze

  def initialize(app) = @app = app

  def call(env)
    return [ 204, HEADERS.dup, [] ] if env["REQUEST_METHOD"] == "OPTIONS"
    status, headers, body = @app.call(env)
    [ status, headers.merge(HEADERS), body ]
  end
end
Rails.application.config.middleware.insert_before 0, PhoneApp
