import PropTypes from 'prop-types';
import SectionTable from './section-table';

function dateRange(entry) {
    const endDate = entry.isCurrent ? 'Present' : entry.endDate;

    if (entry.startDate && endDate) return `${entry.startDate} – ${endDate}`;
    return entry.startDate || endDate;
}

function hasEducationDetails(entry) {
    return [
        entry.institution,
        entry.degree,
        entry.fieldOfStudy,
        entry.location,
        entry.startDate,
        entry.endDate,
    ].some(Boolean);
}

function EducationRow({ entry }) {
    const dates = dateRange(entry);

    return (
        <tr>
            {dates && <th className="date" scope="row">{dates}</th>}
            <td className="data" colSpan={dates ? undefined : 2}>
                {entry.degree && <span className="experience">{entry.degree}</span>}
                {entry.fieldOfStudy && entry.fieldOfStudy !== entry.degree && (
                    <div>{entry.fieldOfStudy}</div>
                )}
                {entry.institution && <div>{entry.institution}</div>}
                {entry.location && <div>{entry.location}</div>}
            </td>
        </tr>
    );
}
EducationRow.propTypes = { entry: PropTypes.object.isRequired };

export default function Education({ entries }) {
    const visibleEntries = entries.filter(hasEducationDetails);

    return (
        <SectionTable title="Education" emptyMessage="No education details added yet.">
            {visibleEntries.map((entry) => <EducationRow key={entry.id} entry={entry} />)}
        </SectionTable>
    );
}
Education.propTypes = {
    entries: PropTypes.arrayOf(PropTypes.object).isRequired,
};
