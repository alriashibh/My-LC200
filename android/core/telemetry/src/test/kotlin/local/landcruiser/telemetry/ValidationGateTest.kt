package local.landcruiser.telemetry
import kotlin.test.*
class ValidationGateTest {
 private val gate = ValidationGate(mapOf("rpm" to Parameter("rpm", 0.0, 16384.0, 15000)))
 private val reading = Reading("rpm", 700.0, "rpm", 1000, "verified-provider")
 @Test fun fresh() { assertEquals(Quality.GOOD, gate.validate(reading, 2000)?.quality) }
 @Test fun stale() { assertEquals(Quality.STALE, gate.validate(reading, 20000)?.quality) }
 @Test fun invalid() { assertNull(gate.validate(reading.copy(value = Double.NaN), 2000)); assertNull(gate.validate(reading.copy(unit = "mph"), 2000)); assertNull(gate.validate(reading.copy(timestamp = 3000), 2000)) }
 @Test fun simulationExcluded() { assertNull(gate.validate(reading.copy(simulated = true), 2000)) }
 @Test fun disconnected() { assertTrue(NoneProvider().read().isEmpty()); assertEquals(Availability.UNAVAILABLE, gate.unavailable().availability) }
}
