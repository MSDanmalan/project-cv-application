import '../styles/education.css'
import PropTypes from 'prop-types'

export default function Education({ schoolName, titleOfStudy, dateOfStudy }) {
    const hasEducation = schoolName || titleOfStudy || dateOfStudy;

    return(
        <table>
            <caption className="visuallyHidden">Education</caption>
            <tbody>
                <tr className="sectionTitleRow">
                    <th className='title' colSpan={2}>Education</th>
                </tr>
                {hasEducation ? (
                    <EducationTableData
                        dateOfStudy={dateOfStudy}
                        titleOfStudy={titleOfStudy}
                        schoolName={schoolName}
                    />
                ) : (
                    <tr>
                        <td className='data' colSpan={2}>No education details added yet.</td>
                    </tr>
                )}
            </tbody>
        </table>
    )
}
Education.propTypes = {
    schoolName: PropTypes.string,
    titleOfStudy: PropTypes.string,
    dateOfStudy: PropTypes.string,
}

export function EducationTableData({schoolName, titleOfStudy, dateOfStudy}) {
    return(
        <tr>
            {dateOfStudy && <th className="date" scope="row">{dateOfStudy}</th>}
            <td className='data' colSpan={dateOfStudy ? undefined : 2}>
                {titleOfStudy}{titleOfStudy && schoolName && <br />}{schoolName}
            </td>
        </tr>
    )
}
EducationTableData.propTypes = {
    schoolName: PropTypes.string,
    titleOfStudy: PropTypes.string,
    dateOfStudy: PropTypes.string,
}
