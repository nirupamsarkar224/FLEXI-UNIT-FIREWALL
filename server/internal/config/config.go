
package config

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

type Config struct {
	AppName           string
	Environment       string
	Port              string
	ReadTimeout       time.Duration
	ReadHeaderTimeout time.Duration
	WriteTimeout      time.Duration
	IdleTimeout       time.Duration
	ShutdownTimeout   time.Duration
}

func Load() (Config, error) {
	cfg := Config{
		AppName:     "FLEXI-UNIT-FIREWALL API",
		Environment: getEnv("APP_ENV", "development"),
		Port:        getEnv("PORT", "8080"),
	}

	if err := validatePort(cfg.Port); err != nil {
		return Config{}, err
	}

	var err error

	cfg.ReadTimeout, err = getDuration(
		"READ_TIMEOUT",
		15*time.Second,
	)
	if err != nil {
		return Config{}, err
	}

	cfg.ReadHeaderTimeout, err = getDuration(
		"READ_HEADER_TIMEOUT",
		5*time.Second,
	)
	if err != nil {
		return Config{}, err
	}

	cfg.WriteTimeout, err = getDuration(
		"WRITE_TIMEOUT",
		15*time.Second,
	)
	if err != nil {
		return Config{}, err
	}

	cfg.IdleTimeout, err = getDuration(
		"IDLE_TIMEOUT",
		60*time.Second,
	)
	if err != nil {
		return Config{}, err
	}

	cfg.ShutdownTimeout, err = getDuration(
		"SHUTDOWN_TIMEOUT",
		10*time.Second,
	)
	if err != nil {
		return Config{}, err
	}

	if cfg.Environment != "development" &&
		cfg.Environment != "staging" &&
		cfg.Environment != "production" {
		return Config{}, fmt.Errorf(
			"APP_ENV must be development, staging, or production",
		)
	}

	return cfg, nil
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)

	if value == "" {
		return fallback
	}

	return value
}

func getDuration(
	key string,
	fallback time.Duration,
) (time.Duration, error) {
	value := os.Getenv(key)

	if value == "" {
		return fallback, nil
	}

	duration, err := time.ParseDuration(value)
	if err != nil {
		return 0, fmt.Errorf(
			"invalid %s duration: %w",
			key,
			err,
		)
	}

	if duration <= 0 {
		return 0, fmt.Errorf(
			"%s must be greater than zero",
			key,
		)
	}

	return duration, nil
}

func validatePort(port string) error {
	value, err := strconv.Atoi(port)
	if err != nil {
		return fmt.Errorf("PORT must be a number")
	}

	if value < 1 || value > 65535 {
		return fmt.Errorf(
			"PORT must be between 1 and 65535",
		)
	}

	return nil
}
