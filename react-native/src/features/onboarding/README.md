# Introductie

`screens/OnboardingScreen.tsx` opent `components/OnboardingFlow.tsx`, dat ook vanuit instellingen en als hulppagina (`screens/GuideScreen.tsx`, route `Guide`) wordt gebruikt. Gedeelde onboardingregels staan in `domain/onboarding.ts`; voorkeuren worden via de gedeelde store bewaard.

De introductie heeft elf stappen: overzicht, lezen bijhouden, hifz-score en kleuren, mushaf, luisteren en herhalen, notities (met import en export), statistieken (met Excel-export), planning, focus, groepen en de app instellen. Elke stap toont een titel, een korte uitleg, waar nodig een oefenvoorbeeld en een kaart **Waar vind je het?** / **Zo werkt het**. De sleutels daarvan komen uit `onboardingGuide(step)`; de nieuwe teksten staan in `i18n/new-ui-copy.json` onder `ui.guide.*` (NL, EN en AR). Stappen die al in de Kotlin-app bestonden, houden hun oorspronkelijke titel en uitleg.

De uitleg is altijd terug te vinden: het vraagteken op Home, **Meer → Uitleg van de app**, **Instellingen → Introductie opnieuw afspelen**, en de knop **Hoe werkt dit?** op Statistieken, Notities en de Hizb-/Juz-/Soeralijsten, die direct bij de passende stap opent.

De eerste introductie bewaart taal, stap en voltooiing. Replay en de hulppagina gebruiken eigen stapstatus en wijzigen geen opgeslagen voorkeuren of voortgang. De oefenvoorbeelden behouden hun lokale demonstratiestatus. De introductieroot zet de geselecteerde taalrichting ook wanneer replay in een native modal staat.

`state/persistence/importedPresentation.ts` activeert na een nieuwe succesvolle Android-import de bewaarde presentatievoorkeuren. Een oudere installatie met voorkeuren maar zonder stageflag geldt als bestaande gebruiker; expliciete `LANGUAGE`/`INTRO_PENDING`-stadia blijven onafgerond. De oorspronkelijke importer en bron-snapshot veranderen niet. Bestaande RN-opslag doorloopt dit importpad niet opnieuw, zodat latere gebruikerskeuzen blijven staan.
