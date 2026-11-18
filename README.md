# suoraan-kalastajalta

## Huutokauppasähköpostin webhook-salaisuus

`send-auction-email` hyväksyy vain tietokantatriggerin kutsut. Migraatio
`2026092301_secure_auction_email_webhook.sql` luo automaattisesti vahvan
satunnaisen salaisuuden suojattuun `internal_function_secrets`-tauluun.
Asiakassovelluksella, anonyymillä käyttäjällä tai tavallisella kirjautuneella
käyttäjällä ei ole tauluun käyttöoikeutta. Edge Function lukee salaisuuden
palvelinroolilla, joten loppukäyttäjän ei tarvitse tehdä mitään.

Turvallinen käyttöönottajärjestys, jolla sähköpostit eivät katkea:

1. Aja migraatio `2026092301_secure_auction_email_webhook.sql`.
2. Ota päivitetty `send-auction-email` käyttöön.
3. Ota päivitetty `send-report-email` käyttöön.
4. Testaa yksi raporttisähköposti sekä huutokaupan avaus- ja päättymisviesti.

Salaisuuden arvoa ei pidä tulostaa lokiin tai siirtää asiakassovellukseen.
