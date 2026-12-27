import { MapPin } from "lucide-react";
import { useWeather } from "@/hooks/useWeather";
import { degrees, kindOf } from "@/lib/weather";
import { WeatherIcon } from "@/components/WeatherDialog";

/** The date with the weather of the user's city; opens the weather. */
export const DateAndWeather = ({ hello, date, onOpen }) => {
  const { known, city, weather } = useWeather();
  const label = weather ? `Погода, ${city.name}: ${degrees(weather.temp)}, ${kindOf(weather.code).text.toLowerCase()}` : city ? `Погода, ${city.name}` : "Выбрать город для погоды";
  return (
    <button className="home-date" onClick={onOpen} aria-label={`${date}. ${label}`} data-testid="home-weather-button">
      <span className="home-hello" data-testid="dashboard-greeting">{hello}</span>
      <span className="home-day">
        <span>{date}</span>
        {known && (
          <span className="home-weather num">
            {weather ? <><WeatherIcon code={weather.code} day={weather.day} size={17} strokeWidth={2} /><b>{degrees(weather.temp)}</b><span className="city">{city.name}</span></>
              : <><MapPin size={15} strokeWidth={2} aria-hidden="true" /><span>{city ? city.name : "Погода"}</span></>}
          </span>
        )}
      </span>
    </button>
  );
};
