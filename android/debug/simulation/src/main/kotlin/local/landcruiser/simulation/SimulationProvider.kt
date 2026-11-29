package local.landcruiser.simulation
import local.landcruiser.telemetry.*
/** Synthetic values only; this module is linked through debugImplementation only. */
class SimulationProvider(private val clock: () -> Long) : VehicleDataProvider {
 override fun read() = listOf(Reading("rpm", 700.0, "rpm", clock(), "simulation", simulated = true))
}
