# Build from the repository root: docker build -f server/Dockerfile -t breedable-server .
FROM ruby:3.3.14-slim AS base
WORKDIR /game/server
ENV RAILS_ENV=production BUNDLE_DEPLOYMENT=1 BUNDLE_PATH=/usr/local/bundle BUNDLE_WITHOUT=development:test
RUN apt-get update -qq && apt-get install -y --no-install-recommends libpq5 libjemalloc2 && rm -rf /var/lib/apt/lists/*

FROM base AS build
RUN apt-get update -qq && apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev pkg-config
COPY server/Gemfile server/Gemfile.lock ./
RUN bundle install && bundle exec bootsnap precompile --gemfile

FROM base
COPY --from=build /usr/local/bundle /usr/local/bundle
# The residents play from the same image, in a container of their own.
COPY --from=node:24-slim /usr/local/bin/node /usr/local/bin/node
COPY prototype/genetics.js /game/prototype/genetics.js
COPY residents/*.js /game/residents/
COPY data/names /game/data/names
COPY server ./
RUN useradd -m game && mkdir -p log tmp && chown -R game log tmp db
USER game
EXPOSE 3000
CMD ["bin/start"]
