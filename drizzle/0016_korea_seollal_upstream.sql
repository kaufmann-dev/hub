-- date-holidays 3.39.2+ starts the KR Seollal span on the day before the lunar new year,
-- so the public calendar now covers it and the replacement rules are obsolete.
DELETE FROM "supported_market_closure"
USING "supported_market"
WHERE "supported_market_closure"."market_id" = "supported_market"."id"
	AND "supported_market"."slug" = 'korea-exchange'
	AND "supported_market_closure"."rule" IN ('korean 01-0-01 P3D', 'korean 01-0-00 P3D');
