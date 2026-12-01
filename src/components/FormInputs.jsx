import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { finlandMunicipalities, fishSpecies } from "../lib/constants.js";
import { finlandMunicipalitiesByRegion, finlandRegions } from "../lib/municipalityRegions.js";
import { normalizeDestinationCities, styles } from "../lib/ui.js";
import { displayCatchText, displaySpeciesName, useI18n } from "../lib/i18n.jsx";

export function MunicipalitySelect({ value, onChange, placeholder = "Valitse paikkakunta" }) {
  const { locale } = useI18n();
  const [query, setQuery] = useState(value || "");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const generatedId = useId();

  const normalizeMunicipality = useCallback(
    (text) =>
      String(text || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("fi-FI")
        .trim(),
    [],
  );

  const filteredMunicipalities = useMemo(() => {
    const normalizedQuery = normalizeMunicipality(query);
    if (!normalizedQuery) return finlandMunicipalities;

    const prefixMatches = [];
    const otherMatches = [];
    finlandMunicipalities.forEach((municipality) => {
      const normalizedMunicipality = normalizeMunicipality(municipality);
      if (normalizedMunicipality.startsWith(normalizedQuery)) {
        prefixMatches.push(municipality);
      } else if (normalizedMunicipality.includes(normalizedQuery)) {
        otherMatches.push(municipality);
      }
    });
    return [...prefixMatches, ...otherMatches];
  }, [normalizeMunicipality, query]);

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    const closeOnOutsidePress = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
        setQuery(value || "");
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [value]);

  const selectMunicipality = (municipality) => {
    setQuery(municipality);
    setIsOpen(false);
    setActiveIndex(-1);
    onChange?.({
      target: { value: municipality },
      currentTarget: { value: municipality },
    });
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) =>
        Math.min(current + 1, filteredMunicipalities.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) =>
        current <= 0 ? filteredMunicipalities.length - 1 : current - 1,
      );
    } else if (event.key === "Enter" && isOpen && filteredMunicipalities.length) {
      event.preventDefault();
      selectMunicipality(filteredMunicipalities[Math.max(activeIndex, 0)]);
    } else if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      setQuery(value || "");
    }
  };

  const listboxId = `municipality-list-${generatedId.replace(/:/g, "")}`;

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%", minWidth: 0 }}>
      <input
        type="search"
        value={query}
        placeholder={displayCatchText("Hae paikkakuntaa", locale)}
        aria-label={displayCatchText(placeholder, locale)}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        autoComplete="off"
        style={{ ...styles.input, boxSizing: "border-box", width: "100%" }}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          const nextQuery = event.target.value;
          setQuery(nextQuery);
          setIsOpen(true);
          setActiveIndex(-1);
          if (!nextQuery) {
            onChange?.({ target: { value: "" }, currentTarget: { value: "" } });
          }
        }}
      />
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          style={{
            position: "absolute",
            zIndex: 1000,
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            maxHeight: 260,
            overflowY: "auto",
            background: "#fff",
            border: "1px solid #b8d8ff",
            borderRadius: 14,
            boxShadow: "0 12px 30px rgba(25, 68, 130, 0.18)",
            padding: 6,
          }}
        >
          {filteredMunicipalities.length ? (
            filteredMunicipalities.map((municipality, index) => (
              <button
                key={municipality}
                id={`${listboxId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={municipality === value}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => selectMunicipality(municipality)}
                onMouseEnter={() => setActiveIndex(index)}
                style={{
                  display: "block",
                  width: "100%",
                  padding: "11px 12px",
                  border: 0,
                  borderRadius: 9,
                  background:
                    index === activeIndex || municipality === value
                      ? "#e8f3ff"
                      : "transparent",
                  color: "#101b34",
                  textAlign: "left",
                  font: "inherit",
                  cursor: "pointer",
                }}
              >
                {municipality}
              </button>
            ))
          ) : (
            <div style={{ padding: "12px", color: "#64748b" }}>
              {displayCatchText("Paikkakuntaa ei löytynyt", locale)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MultiCityInput({ value, onChange, suggestions = [], label = "Valitut kaupungit" }) {
  const { locale } = useI18n();
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const selectedCities = normalizeDestinationCities(value);
  const quickSuggestions = normalizeDestinationCities(suggestions).filter((city) => !selectedCities.includes(city)).slice(0, 8);

  const addCity = (city) => {
    const normalized = String(city || "").trim();
    if (!normalized) return;
    onChange(normalizeDestinationCities([...selectedCities, normalized]));
    setSelectedCity("");
  };

  const removeCity = (city) => {
    onChange(selectedCities.filter((item) => item !== city));
  };

  const addArea = (area) => {
    if (!area) return;
    const areaCities = area === "__all__"
      ? finlandMunicipalities
      : finlandMunicipalitiesByRegion[area] || [];
    onChange(normalizeDestinationCities([...selectedCities, ...areaCities]));
    setSelectedArea("");
  };

  return (
    <div style={{ ...styles.stack, gap: 10 }}>
      <div style={{ ...styles.noticeInfo, padding: "12px 14px" }}>
        <strong>{displayCatchText("Minne voit toimittaa?", locale)}</strong>
        <div style={{ marginTop: 3 }}>{displayCatchText("Valitse ne kaupungit, joihin tämä kalaerä voidaan toimittaa. Ostajat näkevät vain oman toimituskaupunkinsa tarjoukset.", locale)}</div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ minWidth: 220, flex: "1 1 260px" }}>
          <MunicipalitySelect value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)} placeholder="Valitse kaupunki" />
        </div>
        <button type="button" style={styles.button} onClick={() => addCity(selectedCity)} disabled={!selectedCity}>
          {displayCatchText("Lisää kaupunki", locale)}
        </button>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ minWidth: 220, flex: "1 1 260px" }}>
          <select style={styles.input} value={selectedArea} onChange={(e) => setSelectedArea(e.target.value)}>
            <option value="">{displayCatchText("Valitse kaikki kaupungit tai maakunta", locale)}</option>
            <option value="__all__">{displayCatchText("Kaikki kaupungit", locale)}</option>
            <optgroup label={displayCatchText("Maakunnat", locale)}>
              {finlandRegions.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </optgroup>
          </select>
        </div>
        <button type="button" style={styles.button} onClick={() => addArea(selectedArea)} disabled={!selectedArea}>
          {displayCatchText("Lisää alue", locale)}
        </button>
      </div>
      {quickSuggestions.length > 0 ? (
        <div style={{ ...styles.stack, gap: 6 }}>
          <div style={styles.small}>{displayCatchText("Nopeat ehdotukset", locale)}</div>
          <div style={styles.checkboxRow}>
            {quickSuggestions.map((city) => (
              <button key={city} type="button" style={styles.button} onClick={() => addCity(city)}>
                {city}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div
        style={{
          ...styles.stack,
          gap: 9,
          padding: 14,
          border: `1px solid ${selectedCities.length > 0 ? "#86efac" : "#bfdbfe"}`,
          borderRadius: 16,
          background: selectedCities.length > 0 ? "#f0fdf4" : "#f8fafc",
        }}
        aria-live="polite"
      >
        <div style={{ ...styles.rowBetween, gap: 8 }}>
          <div>
            <strong>{displayCatchText(label, locale)} ({selectedCities.length})</strong>
            <div style={{ ...styles.small, marginTop: 2 }}>
              {displayCatchText(selectedCities.length > 0
                ? "Kalaerä näkyy ostajille näissä toimituskaupungeissa."
                : "Valitse vähintään yksi kaupunki, jos toimitat erän itse.", locale)}
            </div>
          </div>
          {selectedCities.length > 0 ? (
            <button type="button" style={{ ...styles.button, padding: "8px 11px", fontSize: 13 }} onClick={() => onChange([])}>
              {displayCatchText("Tyhjennä valinnat", locale)}
            </button>
          ) : null}
        </div>
        {selectedCities.length === 0 ? (
          <div style={{ ...styles.noticeInfo, background: "#fff", borderColor: "#bfdbfe" }}>{displayCatchText("Ei vielä valittuja toimituskaupunkeja.", locale)}</div>
        ) : (
          <div style={styles.checkboxRow}>
            {selectedCities.map((city) => (
              <button
                key={city}
                type="button"
                style={{ ...styles.checkboxCard, background: "#fff", borderColor: "#86efac", color: "#166534" }}
                onClick={() => removeCity(city)}
                aria-label={locale === "sv" ? `Ta bort ${city} från leveransorterna` : locale === "en" ? `Remove ${city} from delivery cities` : `Poista ${city} toimituskaupungeista`}
                title={displayCatchText("Poista toimituskaupunki", locale)}
              >
                ✓ {city} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LandingPlaceInput({ value, onChange, options, placeholder = "Esim. Kyläniemen kalasatama" }) {
  const { locale } = useI18n();
  const savedPlaces = (options || []).filter(Boolean);
  const normalizePlaceKey = (place) => String(place || "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("fi-FI");
  const emitValue = (nextValue) => {
    onChange?.({
      target: { value: nextValue },
      currentTarget: { value: nextValue },
    });
  };
  const getSavedPlaceIfKnown = (rawValue) => {
    const normalized = normalizePlaceKey(rawValue);
    return savedPlaces.find((place) => normalizePlaceKey(place) === normalized);
  };
  return (
    <div style={{ display: "flex", gap: 6, minWidth: 0 }}>
      <input
        style={{ ...styles.input, flex: 1, minWidth: 0 }}
        aria-label={displayCatchText("Purkamispaikka", locale)}
        value={value}
        onChange={(event) => {
          const rawValue = event.target.value;
          const canonicalValue = getSavedPlaceIfKnown(rawValue);
          if (canonicalValue && canonicalValue !== rawValue) {
            emitValue(canonicalValue);
            return;
          }
          onChange?.(event);
        }}
        onBlur={(event) => {
          const canonicalValue = getSavedPlaceIfKnown(event.target.value)
            || String(event.target.value || "").normalize("NFKC").trim().replace(/\s+/g, " ");
          if (canonicalValue !== event.target.value) emitValue(canonicalValue);
        }}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <select
        aria-label={displayCatchText("Valitse tallennettu purkamispaikka", locale)}
        title={displayCatchText(savedPlaces.length ? "Aiemmin tallennetut purkamispaikat" : "Paikka tulee listaan saaliin tallennuksen jälkeen", locale)}
        style={{ ...styles.input, flex: "0 0 44px", width: 44, minHeight: 44, padding: 0, textAlign: "center", fontSize: 18, appearance: "none", WebkitAppearance: "none", cursor: "pointer" }}
        value=""
        disabled={!savedPlaces.length}
        onChange={(event) => {
          if (event.target.value) emitValue(event.target.value);
        }}
      >
        <option value="" disabled>▾</option>
        {savedPlaces.map((place) => <option key={place} value={place}>{place}</option>)}
      </select>
    </div>
  );
}

export function RememberedTextInput({ value, onChange, options, placeholder = "", listId }) {
  return (
    <>
      <input style={styles.input} value={value} onChange={onChange} placeholder={placeholder} list={listId} />
      <datalist id={listId}>
        {(options || []).map((option) => <option key={option} value={option} />)}
      </datalist>
    </>
  );
}

export function FishSpeciesInput({ value, onChange, placeholder = "Valitse tai kirjoita kalalaji", disabled = false }) {
  const { locale } = useI18n();
  return (
    <select style={styles.input} value={value} onChange={onChange} disabled={disabled}>
      <option value="">{displayCatchText(placeholder, locale)}</option>
      {fishSpecies.map((species) => <option key={species} value={species}>{displaySpeciesName(species, locale)}</option>)}
    </select>
  );
}
