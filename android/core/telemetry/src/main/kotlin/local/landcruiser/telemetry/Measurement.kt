package local.landcruiser.telemetry

enum class Availability { AVAILABLE, UNAVAILABLE }
enum class Quality { GOOD, STALE, NONE }
data class Parameter(val unit: String, val minimum: Double, val maximum: Double, val staleMs: Long)
data class Reading(val parameter: String, val value: Double, val unit: String, val timestamp: Long, val source: String, val simulated: Boolean = false)
data class Measurement(val reading: Reading?, val availability: Availability, val quality: Quality, val ageMs: Long?)
fun interface VehicleDataProvider { fun read(): List<Reading> }
class NoneProvider : VehicleDataProvider { override fun read() = emptyList<Reading>() }
class ValidationGate(private val parameters: Map<String, Parameter>, private val allowSimulation: Boolean = false) {
 fun validate(reading: Reading, now: Long): Measurement? {
  val p = parameters[reading.parameter] ?: return null
  if (!reading.value.isFinite() || reading.value !in p.minimum..p.maximum || reading.unit != p.unit || reading.source.isBlank() || reading.timestamp <= 0 || reading.timestamp > now || (reading.simulated && !allowSimulation)) return null
  val age = now - reading.timestamp
  return Measurement(reading, Availability.AVAILABLE, if (age > p.staleMs) Quality.STALE else Quality.GOOD, age)
 }
 fun unavailable() = Measurement(null, Availability.UNAVAILABLE, Quality.NONE, null)
}
