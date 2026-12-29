Rails.application.routes.draw do
  get "up" => "rails/health#show"
  namespace :v1 do
    resource :me, controller: "players", only: %i[show destroy]
    post "players" => "players#create"
    get "me/eggs" => "players#eggs"
    post "me/start" => "players#start"
    get "meadow" => "meadow#show"
    patch "me/place" => "players#place"
    post "me/beat" => "players#beat"
    post "me/places" => "players#discover"
    delete "me/places" => "players#not_now"
    post "players/:id/wave" => "meadow#wave"
    resources :residents, only: %i[index create] do
      get :waiting, on: :collection
    end
    post "code" => "friends#code"
    post "code/scan" => "friends#scan"
    resources :friends, only: %i[index destroy] do
      get :creatures, on: :member
    end
    post "players/:id/block" => "friends#block"
    delete "players/:id/block" => "friends#unblock"
    resources :groves, only: %i[show create destroy] do
      post :invites, on: :member, action: :invite
    end
    post "invites/:id/accept" => "groves#accept"
    delete "invites/:id" => "groves#decline"
    resources :creatures, only: :update do
      member { get :cards, to: "cards#index"; post :picks, to: "cards#create"; post :open; post :dip; post :give; post :release }
    end
    resources :requests, only: %i[create destroy] do
      member { post :accept; post :decline }
    end
  end
end
