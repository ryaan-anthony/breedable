Rails.application.routes.draw do
  get "up" => "rails/health#show"
  namespace :v1 do
    resource :me, controller: "players", only: %i[show destroy]
    post "players" => "players#create"
    get "me/eggs" => "players#eggs"
    post "me/start" => "players#start"
    post "me/guide_egg" => "players#guide_egg"
    get "meadow" => "meadow#show"
    patch "me/place" => "players#place"
    post "players/:id/wave" => "meadow#wave"
    resources :residents, only: %i[index create]
    post "code" => "friends#code"
    post "code/scan" => "friends#scan"
    resources :friends, only: :destroy do
      get :creatures, on: :member
    end
    post "players/:id/block" => "friends#block"
    delete "players/:id/block" => "friends#unblock"
    get "circle_names" => "circles#names"
    resources :circles, only: %i[show create] do
      post :invites, on: :member, action: :invite
      get :table, on: :member
      get "members/:player_id", on: :member, action: :member
    end
    post "invites/:id/accept" => "circles#accept"
    delete "invites/:id" => "circles#decline"
    resources :creatures, only: :update do
      member { post :open; post :breed; post :table, action: :list; delete :table, action: :unlist; post :give; post :release }
    end
    resources :requests, only: %i[create destroy] do
      member { post :accept; post :decline }
    end
  end
end
