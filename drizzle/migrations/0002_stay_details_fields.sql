ALTER TABLE public.farm_stays
  ADD COLUMN stay_type text,
  ADD COLUMN facilities text[] NOT NULL DEFAULT '{}',
  ADD COLUMN is_sample boolean NOT NULL DEFAULT false,
  ADD COLUMN latitude double precision,
  ADD COLUMN longitude double precision,
  ADD CONSTRAINT farm_stays_latitude_check CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  ADD CONSTRAINT farm_stays_longitude_check CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  ADD CONSTRAINT farm_stays_coordinates_pair_check CHECK ((latitude IS NULL) = (longitude IS NULL)),
  ADD CONSTRAINT farm_stays_stay_type_check CHECK (stay_type IS NULL OR char_length(stay_type) BETWEEN 1 AND 60);