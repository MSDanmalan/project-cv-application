import PropTypes from 'prop-types';
import SectionTable from './section-table';

function dateRange(entry) {
    const endDate = entry.isCurrent ? 'Present' : entry.endDate;

    if (entry.startDate && endDate) return `${entry.startDate} – ${endDate}`;
    return entry.startDate || endDate;
}

function hasExperienceDetails(entry) {
    return [
        entry.company,
        entry.jobTitle,
        entry.location,
        entry.employmentType,
        entry.startDate,
        entry.endDate,
        entry.responsibilities,
    ].some(Boolean);
}

function ExperienceRow({ entry }) {
    const dates = dateRange(entry);
    const roleAndCompany = [entry.jobTitle, entry.company].filter(Boolean).join(', ');
    const details = [entry.employmentType, entry.location].filter(Boolean).join(' · ');

    return (
        <tr>
            {dates && <th className="date" scope="row">{dates}</th>}
            <td className="data" colSpan={dates ? undefined : 2}>
                {roleAndCompany && <span className="experience">{roleAndCompany}</span>}
                {details && <div>{details}</div>}
                {entry.responsibilities && <p>{entry.responsibilities}</p>}
            </td>
        </tr>
    );
}
ExperienceRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Experience({ entries }) {
    const visibleEntries = entries.filter(hasExperienceDetails);

    return (
        <SectionTable title="Experience" emptyMessage="No experience details added yet.">
            {visibleEntries.map((entry) => <ExperienceRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Experience.propTypes = {
    entries: PropTypes.arrayOf(PropTypes.object).isRequired,
};
